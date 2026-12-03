from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud import student as student_crud
from app.crud import user as user_crud
from app.models.user import User, UserRole
from app.schemas.auth import TokenResponse
from app.schemas.user import UserCreate, UserResponse
from app.utils.security import create_access_token, verify_password


def register_user(db: Session, payload: UserCreate, force_allow_admin: bool = False) -> User:
    """Register a new user while enforcing email uniqueness and role rules."""
    if user_crud.get_user_by_email(db, payload.email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists.",
        )

    if payload.role == UserRole.ADMIN and not force_allow_admin:
        # Allow bootstrapping the initial administrator when none exists yet.
        if user_crud.count_admins(db) > 0:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Administrator accounts can only be created by an existing administrator.",
            )

    if payload.role == UserRole.TEACHER and not force_allow_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teacher accounts can only be created by an administrator.",
        )

    user = user_crud.create_user(db, payload)

    if user.role == UserRole.STUDENT:
        existing_student = student_crud.get_student_by_email(db, user.email)
        if existing_student and existing_student.user_id is None:
            existing_student.user_id = user.id
            db.commit()

    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    """Authenticate a user by email and password."""
    user = user_crud.get_user_by_email(db, email)
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )
    return user


def issue_token_response(user: User) -> TokenResponse:
    """Create a JWT access token response for the authenticated user."""
    token = create_access_token(subject=user.id, role=user.role.value)
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )
