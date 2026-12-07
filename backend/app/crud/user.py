from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserUpdate
from app.utils.security import hash_password


def get_user_by_id(db: Session, user_id: int) -> User | None:
    return db.get(User, user_id)


def get_user_by_email(db: Session, email: str) -> User | None:
    stmt = select(User).where(User.email == email.strip().lower())
    return db.scalar(stmt)


def count_admins(db: Session) -> int:
    stmt = select(func.count(User.id)).where(User.role == UserRole.ADMIN)
    return int(db.scalar(stmt) or 0)


def list_users(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    role: UserRole | None = None,
    search: str | None = None,
    is_active: bool | None = None,
) -> list[User]:
    filters = []
    if role is not None:
        filters.append(User.role == role)
    if is_active is not None:
        filters.append(User.is_active == is_active)
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(or_(User.full_name.ilike(pattern), User.email.ilike(pattern)))

    stmt = (
        select(User)
        .where(*filters)
        .order_by(User.id.asc())
        .offset(skip)
        .limit(limit)
    )
    return list(db.scalars(stmt).all())


def list_teachers(db: Session) -> list[User]:
    stmt = (
        select(User)
        .where(User.role == UserRole.TEACHER, User.is_active.is_(True))
        .order_by(User.full_name.asc())
    )
    return list(db.scalars(stmt).all())


def create_user(db: Session, payload: UserCreate) -> User:
    user = User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role=payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def update_user(db: Session, user: User, payload: UserUpdate) -> User:
    updates = payload.model_dump(exclude_unset=True)
    password = updates.pop("password", None)
    for field, value in updates.items():
        setattr(user, field, value)
    if password:
        user.hashed_password = hash_password(password)
    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, user: User) -> None:
    db.delete(user)
    db.commit()
