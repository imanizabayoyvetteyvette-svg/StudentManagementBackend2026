from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.models.course import Course
from app.models.student import Student, student_courses
from app.models.user import User, UserRole
from app.utils.dependencies import require_admin
from config import settings
from database import get_db

router = APIRouter()


class SystemInfoResponse(BaseModel):
    """System status and aggregate counts for administrators."""

    app_name: str
    app_version: str
    database_dialect: str
    database_name: str
    database_connected: bool
    total_users: int
    total_admins: int
    total_teachers: int
    total_student_users: int
    total_student_records: int
    total_courses: int
    total_enrollments: int


@router.get(
    "/info",
    response_model=SystemInfoResponse,
    status_code=status.HTTP_200_OK,
    summary="Get live system and database statistics (Administrator only)",
)
def get_system_info(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SystemInfoResponse:
    db.execute(text("SELECT 1"))
    dialect = db.get_bind().dialect.name
    return SystemInfoResponse(
        app_name=settings.APP_NAME,
        app_version=settings.APP_VERSION,
        database_dialect=dialect,
        database_name=settings.DB_NAME,
        database_connected=True,
        total_users=int(db.scalar(select(func.count(User.id))) or 0),
        total_admins=int(
            db.scalar(select(func.count(User.id)).where(User.role == UserRole.ADMIN)) or 0
        ),
        total_teachers=int(
            db.scalar(select(func.count(User.id)).where(User.role == UserRole.TEACHER)) or 0
        ),
        total_student_users=int(
            db.scalar(select(func.count(User.id)).where(User.role == UserRole.STUDENT)) or 0
        ),
        total_student_records=int(db.scalar(select(func.count(Student.id))) or 0),
        total_courses=int(db.scalar(select(func.count(Course.id))) or 0),
        total_enrollments=int(
            db.scalar(select(func.count()).select_from(student_courses)) or 0
        ),
    )
