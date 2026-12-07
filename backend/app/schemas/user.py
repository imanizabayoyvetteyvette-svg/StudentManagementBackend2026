from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.user import UserRole


def _normalize_role(value: Any) -> Any:
    if isinstance(value, str):
        return value.strip().lower()
    return value


class UserBase(BaseModel):
    """Shared user attributes."""

    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserCreate(UserBase):
    """Payload to register a new user."""

    password: str = Field(..., min_length=6, max_length=72)
    role: UserRole = UserRole.STUDENT

    @field_validator("role", mode="before")
    @classmethod
    def normalize_role_input(cls, value: Any) -> Any:
        return _normalize_role(value)


class UserUpdate(BaseModel):
    """Payload to update an existing user (Admin)."""

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    email: EmailStr | None = None
    role: UserRole | None = None
    is_active: bool | None = None
    password: str | None = Field(default=None, min_length=6, max_length=72)

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_optional_email(cls, value: EmailStr | None) -> str | None:
        return None if value is None else str(value).strip().lower()

    @field_validator("role", mode="before")
    @classmethod
    def normalize_optional_role(cls, value: Any) -> Any:
        return _normalize_role(value)


class UserSelfUpdate(BaseModel):
    """Payload for a logged-in user to update their own name or password."""

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    current_password: str | None = Field(default=None, min_length=1, max_length=72)
    new_password: str | None = Field(default=None, min_length=6, max_length=72)

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned


class TeacherSummary(BaseModel):
    """Lightweight teacher summary for course assignment and dropdowns."""

    id: int
    full_name: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class UserResponse(UserBase):
    """Serialized user representation."""

    id: int
    role: UserRole
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
