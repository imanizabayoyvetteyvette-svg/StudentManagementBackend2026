from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.crud import student as student_crud
from app.models.user import User, UserRole
from app.schemas.course import MessageResponse
from app.schemas.student import (
    CourseSummary,
    StudentCreate,
    StudentListResponse,
    StudentResponse,
    StudentUpdate,
)
from app.services import student_service
from app.utils.dependencies import require_admin, require_authenticated, require_staff
from database import get_db

router = APIRouter()


@router.post(
    "/",
    response_model=StudentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new student (Administrator only)",
)
def create_student(
    payload: StudentCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> StudentResponse:
    student = student_service.register_student(db, payload)
    return StudentResponse.model_validate(student)


@router.get(
    "/",
    response_model=StudentListResponse,
    status_code=status.HTTP_200_OK,
    summary="List, search, and filter students (Admin sees all; Teacher sees assigned students)",
)
def get_students(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    search: str | None = Query(
        default=None,
        description="Search by first name, last name, email, or registration number",
    ),
    department: str | None = Query(default=None, description="Filter by department"),
    academic_year: str | None = Query(default=None, description="Filter by academic year"),
    gender: str | None = Query(default=None, description="Filter by gender (Male, Female, Other)"),
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> StudentListResponse:
    teacher_scope_id = current_user.id if current_user.role == UserRole.TEACHER else None
    items, total = student_crud.list_students(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        department=department,
        academic_year=academic_year,
        gender=gender,
        teacher_user_id=teacher_scope_id,
    )
    return StudentListResponse(
        total=total,
        skip=skip,
        limit=limit,
        items=[StudentResponse.model_validate(s) for s in items],
    )


@router.get(
    "/me",
    response_model=StudentResponse,
    status_code=status.HTTP_200_OK,
    summary="Get student profile linked to the logged-in user",
)
def get_my_student_profile(
    current_user: User = Depends(require_authenticated),
    db: Session = Depends(get_db),
) -> StudentResponse:
    student = student_crud.get_student_by_user_id(db, current_user.id)
    if not student:
        by_email = student_crud.get_student_by_email(db, current_user.email)
        if by_email and by_email.user_id is None:
            by_email.user_id = current_user.id
            db.commit()
            student = student_crud.get_student_by_id(db, by_email.id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No student profile is linked to this user account.",
        )
    return StudentResponse.model_validate(student)


@router.get(
    "/{student_id}",
    response_model=StudentResponse,
    status_code=status.HTTP_200_OK,
    summary="Get a student by ID (Admin, assigned Teacher, or own Student)",
)
def get_student(
    student_id: int,
    current_user: User = Depends(require_authenticated),
    db: Session = Depends(get_db),
) -> StudentResponse:
    student = student_service.get_student_or_404(db, student_id)
    student_service.ensure_can_access_student(db, current_user, student)
    return StudentResponse.model_validate(student)


@router.put(
    "/{student_id}",
    response_model=StudentResponse,
    status_code=status.HTTP_200_OK,
    summary="Update student information (Admin or assigned Teacher)",
)
def update_student(
    student_id: int,
    payload: StudentUpdate,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> StudentResponse:
    existing = student_service.get_student_or_404(db, student_id)
    student_service.ensure_can_modify_student(db, current_user, existing)
    if current_user.role == UserRole.TEACHER and "user_id" in payload.model_fields_set:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can change student account linkage.",
        )
    student = student_service.update_student_record(db, student_id, payload)
    return StudentResponse.model_validate(student)


@router.delete(
    "/{student_id}",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete a student (Administrator only)",
)
def delete_student(
    student_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    student_service.remove_student(db, student_id)
    return MessageResponse(message=f"Student {student_id} deleted successfully.")


@router.get(
    "/{student_id}/courses",
    response_model=list[CourseSummary],
    status_code=status.HTTP_200_OK,
    summary="List courses a student is enrolled in",
)
def get_student_courses(
    student_id: int,
    current_user: User = Depends(require_authenticated),
    db: Session = Depends(get_db),
) -> list[CourseSummary]:
    student = student_service.get_student_or_404(db, student_id)
    student_service.ensure_can_access_student(db, current_user, student)
    return [CourseSummary.model_validate(c) for c in student.courses]
