from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud import student as student_crud
from app.crud import user as user_crud
from app.models.student import Student
from app.models.user import User, UserRole
from app.schemas.student import StudentCreate, StudentUpdate


def _validate_linked_user(
    db: Session,
    user_id: int | None,
    current_student_id: int | None = None,
) -> None:
    if user_id is None:
        return
    if not user_crud.get_user_by_id(db, user_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with ID {user_id} was not found.",
        )
    linked = student_crud.get_student_by_user_id(db, user_id)
    if linked and linked.id != current_student_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This user account is already linked to another student profile.",
        )


def register_student(db: Session, payload: StudentCreate) -> Student:
    """Validate uniqueness constraints and create a new student record."""
    if student_crud.get_student_by_reg_number(db, payload.registration_number):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Registration number '{payload.registration_number}' already exists.",
        )
    if student_crud.get_student_by_email(db, payload.email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A student with email '{payload.email}' already exists.",
        )
    if payload.user_id is None:
        matching_user = user_crud.get_user_by_email(db, payload.email)
        if (
            matching_user
            and matching_user.role == UserRole.STUDENT
            and student_crud.get_student_by_user_id(db, matching_user.id) is None
        ):
            payload = payload.model_copy(update={"user_id": matching_user.id})

    _validate_linked_user(db, payload.user_id)
    return student_crud.create_student(db, payload)


def ensure_can_access_student(db: Session, current_user: User, student: Student) -> None:
    """Enforce role-based read access to a student profile."""
    if current_user.role == UserRole.ADMIN:
        return
    if current_user.role == UserRole.TEACHER:
        if student_crud.is_student_assigned_to_teacher(db, student.id, current_user.id):
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teachers can only view students enrolled in their assigned courses.",
        )
    if student.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Students can only view their own academic profile.",
        )


def ensure_can_modify_student(db: Session, current_user: User, student: Student) -> None:
    """Enforce role-based write access (Admin or assigned Teacher)."""
    if current_user.role == UserRole.ADMIN:
        return
    if current_user.role == UserRole.TEACHER:
        if student_crud.is_student_assigned_to_teacher(db, student.id, current_user.id):
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teachers can only update students enrolled in their assigned courses.",
        )
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to update student records.",
    )


def get_student_or_404(db: Session, student_id: int) -> Student:
    student = student_crud.get_student_by_id(db, student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with ID {student_id} not found.",
        )
    return student


def update_student_record(db: Session, student_id: int, payload: StudentUpdate) -> Student:
    """Update student fields while preventing duplicate registration numbers or emails."""
    student = get_student_or_404(db, student_id)

    if (
        payload.registration_number is not None
        and payload.registration_number != student.registration_number
    ):
        existing_reg = student_crud.get_student_by_reg_number(db, payload.registration_number)
        if existing_reg and existing_reg.id != student.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Registration number '{payload.registration_number}' already exists.",
            )

    if payload.email is not None and payload.email != student.email:
        existing_email = student_crud.get_student_by_email(db, payload.email)
        if existing_email and existing_email.id != student.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A student with email '{payload.email}' already exists.",
            )

    if "user_id" in payload.model_fields_set:
        _validate_linked_user(db, payload.user_id, current_student_id=student.id)

    return student_crud.update_student(db, student, payload)


def remove_student(db: Session, student_id: int) -> None:
    student = get_student_or_404(db, student_id)
    student_crud.delete_student(db, student)
