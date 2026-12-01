import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.routers import auth, courses, students, users
from config import settings

logger = logging.getLogger("studentmanagementbackend")


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Application startup/shutdown lifecycle without destructive DB actions."""
    logger.info("Starting %s v%s", settings.APP_NAME, settings.APP_VERSION)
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

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(_: Request, exc: SQLAlchemyError) -> JSONResponse:
    logger.exception("Database error occurred: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred while processing the request."},
    )


app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(students.router, prefix="/api/students", tags=["Students"])
app.include_router(courses.router, prefix="/api/courses", tags=["Courses"])


@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    """Root status endpoint."""
    return {
        "message": "Student Management Backend System is running.",
        "docs": "/api/docs",
        "redoc": "/api/redoc",
    }


@app.get("/api/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """API health check endpoint."""
    return {"status": "ok", "service": "studentmanagementbackend"}
