import re
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.user import TeacherSummary

COURSE_CODE_RE = re.compile(r"^[A-Za-z0-9\-_]{2,30}$")


class StudentSummary(BaseModel):
    """Lightweight student summary nested inside course responses."""

    id: int
    first_name: str
    last_name: str
    registration_number: str
    email: str
    department: str
    academic_year: str

    model_config = ConfigDict(from_attributes=True)


class CourseBase(BaseModel):
    """Shared validated course fields."""

    course_code: str = Field(..., min_length=2, max_length=30)
    title: str = Field(..., min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    credits: int = Field(default=3, ge=1, le=30)
    department: str = Field(..., min_length=2, max_length=120)
    instructor: str | None = Field(default=None, max_length=120)
    teacher_id: int | None = Field(default=None, ge=1)

    @field_validator("course_code")
    @classmethod
    def validate_course_code(cls, v: str) -> str:
        cleaned = v.strip().upper()
        if not COURSE_CODE_RE.match(cleaned):
            raise ValueError(
                "Course code must be 2-30 characters using letters, numbers, '-', or '_'."
            )
        return cleaned

    @field_validator("title", "department")
    @classmethod
    def clean_required(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Value must be at least 2 characters.")
        return cleaned

    @field_validator("description", "instructor")
    @classmethod
    def clean_optional(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None


class CourseCreate(CourseBase):
    """Payload to create a new course."""


class CourseUpdate(BaseModel):
    """Payload to update an existing course."""

    course_code: str | None = Field(default=None, min_length=2, max_length=30)
    title: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    credits: int | None = Field(default=None, ge=1, le=30)
    department: str | None = Field(default=None, min_length=2, max_length=120)
    instructor: str | None = Field(default=None, max_length=120)
    teacher_id: int | None = Field(default=None, ge=1)

    @field_validator("course_code")
    @classmethod
    def validate_optional_code(cls, v: str | None) -> str | None:
        return None if v is None else CourseBase.validate_course_code(v)

    @field_validator("title", "department")
    @classmethod
    def clean_optional_required(cls, v: str | None) -> str | None:
        return None if v is None else CourseBase.clean_required(v)

    @field_validator("description", "instructor")
    @classmethod
    def clean_optional_text(cls, v: str | None) -> str | None:
        return CourseBase.clean_optional(v)


class CourseResponse(CourseBase):
    """Serialized course details with assigned teacher and enrolled students."""

    id: int
    created_at: datetime
    updated_at: datetime
    teacher: TeacherSummary | None = None
    students: list[StudentSummary] = []

    model_config = ConfigDict(from_attributes=True)


class CourseListResponse(BaseModel):
    """Paginated course listing response."""

    total: int
    skip: int
    limit: int
    items: list[CourseResponse]


class EnrollmentRequest(BaseModel):
    """Payload to assign a student to a course."""

    student_id: int = Field(..., ge=1)


class MessageResponse(BaseModel):
    """Generic status message response."""

    message: str
