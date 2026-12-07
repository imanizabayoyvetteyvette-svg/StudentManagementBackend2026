import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import HTMLResponse, JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import OperationalError, ProgrammingError, SQLAlchemyError

import app.models  # noqa: F401 - ensure all ORM models are registered
from app.routers import auth, courses, students, system, users
from config import settings
from database import engine

logger = logging.getLogger("studentmanagementbackend")


def _check_database_health() -> tuple[bool, str | None]:
    """Verify non-destructive database connectivity."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True, None
    except SQLAlchemyError as exc:
        return False, str(exc.__class__.__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Verify database connectivity non-destructively on startup."""
    logger.info("Starting %s v%s", settings.APP_NAME, settings.APP_VERSION)
    ok, err = _check_database_health()
    if ok:
        logger.info("Database connection verified (%s).", engine.dialect.name)
    else:
        logger.warning("Database connection check failed on startup: %s", err)
    yield
    logger.info("Shutting down %s", settings.APP_NAME)


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "REST API for Student Management System supporting JWT authentication, "
        "role-based access control, student records, and course enrollments."
    ),
    version=settings.APP_VERSION,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# Configure CORS for Expo mobile & web frontends
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(OperationalError)
async def db_operational_error_handler(_: Request, exc: OperationalError) -> JSONResponse:
    logger.exception("Database connection/operational error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "detail": (
                "Database connection failed. Verify DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME "
                "in backend/.env and ensure MySQL is running."
            )
        },
    )


@app.exception_handler(ProgrammingError)
async def db_programming_error_handler(_: Request, exc: ProgrammingError) -> JSONResponse:
    logger.exception("Database schema/programming error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "detail": (
                "Database schema is not initialized or invalid. "
                "Ensure student_management_db exists and run 'alembic upgrade head'."
            )
        },
    )


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(_: Request, exc: SQLAlchemyError) -> JSONResponse:
    logger.exception("Database error occurred: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred while processing the request."},
    )


# Register API routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(students.router, prefix="/api/students", tags=["Students"])
app.include_router(courses.router, prefix="/api/courses", tags=["Courses"])
app.include_router(system.router, prefix="/api/system", tags=["System"])


@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    """Root status endpoint."""
    return {
        "message": "Student Management Backend System is running.",
        "docs": "/docs",
        "api_docs": "/api/docs",
        "redoc": "/api/redoc",
        "health": "/health",
    }


@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """API and database health check endpoint."""
    db_ok, db_err = _check_database_health()
    payload: dict[str, str] = {
        "status": "ok",
        "service": "studentmanagementbackend",
        "database": "connected" if db_ok else "unavailable",
    }
    if db_err and settings.DEBUG:
        payload["database_error"] = db_err
    return payload


@app.get("/docs", include_in_schema=False)
def swagger_ui_alias() -> HTMLResponse:
    """Serve Swagger UI at /docs in addition to /api/docs."""
    return get_swagger_ui_html(
        openapi_url=app.openapi_url or "/api/openapi.json",
        title=f"{app.title} - Swagger UI",
        oauth2_redirect_url=app.swagger_ui_oauth2_redirect_url,
    )


@app.get("/openapi.json", include_in_schema=False)
def openapi_schema_alias() -> JSONResponse:
    """Expose OpenAPI schema at /openapi.json in addition to /api/openapi.json."""
    return JSONResponse(content=app.openapi())
