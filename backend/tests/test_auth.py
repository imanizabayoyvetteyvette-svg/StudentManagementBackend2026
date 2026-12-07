from fastapi.testclient import TestClient


def test_user_registration_and_login_flow(client: TestClient):
    reg_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Alice Admin",
            "email": "alice@school.edu",
            "password": "StrongPassword123",
            "role": "admin",
        },
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["token_type"] == "bearer"
    assert reg_data["user"]["email"] == "alice@school.edu"
    assert reg_data["user"]["role"] == "admin"

    # Duplicate email is rejected
    dup_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Alice Duplicate",
            "email": "alice@school.edu",
            "password": "StrongPassword123",
            "role": "student",
        },
    )
    assert dup_res.status_code == 409

    # Subsequent public admin registration is forbidden once an admin exists
    second_admin_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Rogue Admin",
            "email": "rogue@school.edu",
            "password": "StrongPassword123",
            "role": "admin",
        },
    )
    assert second_admin_res.status_code == 403

    # Public teacher registration is also forbidden (must be created by admin)
    public_teacher_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Public Teacher",
            "email": "pubteacher@school.edu",
            "password": "StrongPassword123",
            "role": "teacher",
        },
    )
    assert public_teacher_res.status_code == 403

    # JSON login works
    login_res = client.post(
        "/api/auth/login",
        json={"email": "alice@school.edu", "password": "StrongPassword123"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # OAuth2 form login works for Swagger Authorize
    oauth_res = client.post(
        "/api/auth/token",
        data={"username": "alice@school.edu", "password": "StrongPassword123"},
    )
    assert oauth_res.status_code == 200
    assert "access_token" in oauth_res.json()

    # Invalid password fails
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alice@school.edu", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # /me endpoint returns authenticated profile
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "alice@school.edu"


def test_role_based_user_management(
    client: TestClient,
    admin_headers: dict[str, str],
    student_headers: dict[str, str],
):
    # Student cannot list all users or view system info
    student_list_res = client.get("/api/users/", headers=student_headers)
    assert student_list_res.status_code == 403
    assert client.get("/api/system/info", headers=student_headers).status_code == 403

    # Admin can list users, create teacher & another admin, and view system info
    admin_list_res = client.get("/api/users/", headers=admin_headers)
    assert admin_list_res.status_code == 200
    assert len(admin_list_res.json()) == 2

    create_teacher_res = client.post(
        "/api/users/",
        headers=admin_headers,
        json={
            "full_name": "Dr. Grace Teacher",
            "email": "grace.teacher@school.edu",
            "password": "StrongPassword123",
            "role": "teacher",
        },
    )
    assert create_teacher_res.status_code == 201
    assert create_teacher_res.json()["role"] == "teacher"

    create_admin_res = client.post(
        "/api/users/",
        headers=admin_headers,
        json={
            "full_name": "Second Admin",
            "email": "admin2@school.edu",
            "password": "StrongPassword123",
            "role": "admin",
        },
    )
    assert create_admin_res.status_code == 201
    assert create_admin_res.json()["role"] == "admin"
    second_id = create_admin_res.json()["id"]

    # Admin system info reflects both admins and the teacher before demotion/deletion
    sys_before = client.get("/api/system/info", headers=admin_headers)
    assert sys_before.status_code == 200
    assert sys_before.json()["total_teachers"] == 1
    assert sys_before.json()["total_admins"] == 2

    # Admin can update user details, role, and password
    upd_res = client.put(
        f"/api/users/{second_id}",
        headers=admin_headers,
        json={
            "full_name": "Updated Admin",
            "email": "admin2.updated@school.edu",
            "role": "student",
            "is_active": True,
            "password": "NewPassword456",
        },
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["full_name"] == "Updated Admin"
    assert upd_res.json()["role"] == "student"

    # Login with new email & password works
    relogin = client.post(
        "/api/auth/login",
        json={"email": "admin2.updated@school.edu", "password": "NewPassword456"},
    )
    assert relogin.status_code == 200

    # Duplicate email on user update is rejected
    dup_upd = client.put(
        f"/api/users/{second_id}",
        headers=admin_headers,
        json={"email": "admin@school.edu"},
    )
    assert dup_upd.status_code == 409

    # Admin can delete another user
    del_res = client.delete(f"/api/users/{second_id}", headers=admin_headers)
    assert del_res.status_code == 200

    # Admin system info returns updated live aggregates
    sys_res = client.get("/api/system/info", headers=admin_headers)
    assert sys_res.status_code == 200
    assert sys_res.json()["total_teachers"] == 1
    assert sys_res.json()["total_admins"] == 1

    # User self profile update & password change
    upd_me = client.put(
        "/api/users/me",
        headers=student_headers,
        json={"full_name": "Jane Updated"},
    )
    assert upd_me.status_code == 200
    assert upd_me.json()["full_name"] == "Jane Updated"


def test_docs_and_health_endpoints(client: TestClient):
    assert client.get("/").status_code == 200
    assert client.get("/health").json()["status"] == "ok"
    assert client.get("/api/health").json()["status"] == "ok"
    assert client.get("/docs").status_code == 200
    assert client.get("/api/docs").status_code == 200
    assert client.get("/api/redoc").status_code == 200
    assert client.get("/openapi.json").status_code == 200
    assert client.get("/api/openapi.json").status_code == 200


def test_invalid_and_expired_jwt_rejected(client: TestClient):
    from datetime import timedelta
    from app.utils.security import create_access_token

    assert client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code == 401
    expired = create_access_token(subject=1, role="admin", expires_delta=timedelta(minutes=-5))
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401
