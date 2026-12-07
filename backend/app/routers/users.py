from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.crud import user as user_crud
from app.models.user import User, UserRole
from app.schemas.course import MessageResponse
from app.schemas.user import (
    TeacherSummary,
    UserCreate,
    UserResponse,
    UserSelfUpdate,
    UserUpdate,
)
from app.services import auth_service
from app.utils.dependencies import get_current_user, require_admin, require_staff
from app.utils.security import hash_password, verify_password
from database import get_db

router = APIRouter()


@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Get logged-in user profile",
)
def get_my_profile(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)


@router.put(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Update logged-in user's own name or password",
)
def update_my_profile(
    payload: UserSelfUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    if payload.full_name is not None:
        current_user.full_name = payload.full_name
    if payload.new_password is not None:
        if not payload.current_password or not verify_password(
            payload.current_password, current_user.hashed_password
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect.",
            )
        current_user.hashed_password = hash_password(payload.new_password)
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.get(
    "/teachers",
    response_model=list[TeacherSummary],
    status_code=status.HTTP_200_OK,
    summary="List active teachers (Admin or Teacher)",
)
def list_active_teachers(
    _: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> list[TeacherSummary]:
    teachers = user_crud.list_teachers(db)
    return [TeacherSummary.model_validate(t) for t in teachers]


@router.get(
    "/",
    response_model=list[UserResponse],
    status_code=status.HTTP_200_OK,
    summary="List all users with optional role and search filters (Administrator only)",
)
def list_all_users(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=200),
    role: UserRole | None = Query(default=None, description="Filter by user role"),
    search: str | None = Query(default=None, description="Search by full name or email"),
    is_active: bool | None = Query(default=None, description="Filter by active status"),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    users = user_crud.list_users(
        db,
        skip=skip,
        limit=limit,
        role=role,
        search=search,
        is_active=is_active,
    )
    return [UserResponse.model_validate(u) for u in users]


@router.post(
    "/",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a user with any role (Administrator only)",
)
def create_user_by_admin(
    payload: UserCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserResponse:
    user = auth_service.register_user(db, payload, force_allow_admin=True)
    return UserResponse.model_validate(user)


@router.get(
    "/{user_id}",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Get user by ID",
)
def get_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    if current_user.role != UserRole.ADMIN and current_user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own user profile.",
        )
    user = user_crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with ID {user_id} not found.",
        )
    return UserResponse.model_validate(user)


@router.put(
    "/{user_id}",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Update a user (Administrator only)",
)
def update_user_account(
    user_id: int,
    payload: UserUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserResponse:
    user = user_crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with ID {user_id} not found.",
        )
    if payload.email is not None and payload.email != user.email:
        existing = user_crud.get_user_by_email(db, payload.email)
        if existing and existing.id != user.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists.",
            )
    updated = user_crud.update_user(db, user, payload)
    return UserResponse.model_validate(updated)


@router.delete(
    "/{user_id}",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete a user (Administrator only)",
)
def delete_user_account(
    user_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    if current_user.id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot delete their own active account.",
        )
    user = user_crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with ID {user_id} not found.",
        )
    user_crud.delete_user(db, user)
    return MessageResponse(message=f"User {user_id} deleted successfully.")
