from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401
from database import Base, get_db
from main import app

SQLALCHEMY_TEST_DATABASE_URL = "sqlite://"

test_engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)


@event.listens_for(test_engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def _override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def register_and_get_headers(
    client: TestClient,
    full_name: str,
    email: str,
    password: str,
    role: str = "student",
) -> dict[str, str]:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": password,
            "role": role,
        },
    )
    assert response.status_code == 201, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_headers(client: TestClient) -> dict[str, str]:
    return register_and_get_headers(
        client,
        full_name="System Administrator",
        email="admin@school.edu",
        password="AdminPassword123!",
        role="admin",
    )


@pytest.fixture()
def student_headers(client: TestClient, admin_headers: dict[str, str]) -> dict[str, str]:
    # Ensure admin is already bootstrapped before registering a student user
    _ = admin_headers
    return register_and_get_headers(
        client,
        full_name="Jane Student",
        email="jane.student@school.edu",
        password="StudentPassword123!",
        role="student",
    )


@pytest.fixture()
def teacher_user_and_headers(
    client: TestClient, admin_headers: dict[str, str]
) -> tuple[dict, dict[str, str]]:
    create_res = client.post(
        "/api/users/",
        headers=admin_headers,
        json={
            "full_name": "Prof. Samuel Teacher",
            "email": "teacher@school.edu",
            "password": "TeacherPassword123!",
            "role": "teacher",
        },
    )
    assert create_res.status_code == 201, create_res.text
    login_res = client.post(
        "/api/auth/login",
        json={"email": "teacher@school.edu", "password": "TeacherPassword123!"},
    )
    assert login_res.status_code == 200, login_res.text
    token = login_res.json()["access_token"]
    return create_res.json(), {"Authorization": f"Bearer {token}"}
