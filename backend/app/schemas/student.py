import re
from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

ALLOWED_GENDERS = {"male": "Male", "female": "Female", "other": "Other"}
REG_NUMBER_RE = re.compile(r"^[A-Za-z0-9\-_/]{3,50}$")
PHONE_RE = re.compile(r"^[+\d\s\-()]{7,30}$")


def _strip_required(value: str, label: str, min_len: int = 1) -> str:
    cleaned = value.strip()
    if len(cleaned) < min_len:
        raise ValueError(f"{label} must be at least {min_len} characters.")
    return cleaned


class CourseSummary(BaseModel):
    """Lightweight course summary nested inside student responses."""

    id: int
    course_code: str
    title: str
    credits: int
    department: str

    model_config = ConfigDict(from_attributes=True)


class StudentBase(BaseModel):
    """Shared validated student fields."""

    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    registration_number: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    gender: str = Field(..., min_length=1, max_length=20)
    date_of_birth: date
    phone_number: str = Field(..., min_length=7, max_length=30)
    address: str = Field(..., min_length=2, max_length=255)
    department: str = Field(..., min_length=2, max_length=120)
    academic_year: str = Field(..., min_length=2, max_length=30)

    @field_validator("first_name")
    @classmethod
    def validate_first_name(cls, v: str) -> str:
        return _strip_required(v, "First name", 1)

    @field_validator("last_name")
    @classmethod
    def validate_last_name(cls, v: str) -> str:
        return _strip_required(v, "Last name", 1)

    @field_validator("registration_number")
    @classmethod
    def validate_registration_number(cls, v: str) -> str:
        cleaned = v.strip().upper()
        if not REG_NUMBER_RE.match(cleaned):
            raise ValueError(
                "Registration number must be 3-50 characters using letters, numbers, '-', '_', or '/'."
            )
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: EmailStr) -> str:
        return str(v).strip().lower()

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, v: str) -> str:
        normalized = ALLOWED_GENDERS.get(v.strip().lower())
        if not normalized:
            raise ValueError("Gender must be one of: Male, Female, Other.")
        return normalized

    @field_validator("date_of_birth")
    @classmethod
    def validate_dob(cls, v: date) -> date:
        if v >= date.today():
            raise ValueError("Date of birth must be in the past.")
        return v

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        cleaned = v.strip()
        digits = re.sub(r"\D", "", cleaned)
        if not PHONE_RE.match(cleaned) or len(digits) < 7:
            raise ValueError("Phone number must contain at least 7 digits and valid phone characters.")
        return cleaned

    @field_validator("address", "department", "academic_year")
    @classmethod
    def validate_text_fields(cls, v: str) -> str:
        return _strip_required(v, "Field", 2)


class StudentCreate(StudentBase):
    """Payload to register a new student."""

    user_id: int | None = None


class StudentUpdate(BaseModel):
    """Payload to partially or fully update a student record."""

    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    registration_number: str | None = Field(default=None, min_length=3, max_length=50)
    email: EmailStr | None = None
    gender: str | None = Field(default=None, min_length=1, max_length=20)
    date_of_birth: date | None = None
    phone_number: str | None = Field(default=None, min_length=7, max_length=30)
    address: str | None = Field(default=None, min_length=2, max_length=255)
    department: str | None = Field(default=None, min_length=2, max_length=120)
    academic_year: str | None = Field(default=None, min_length=2, max_length=30)
    user_id: int | None = None

    @field_validator("first_name", "last_name")
    @classmethod
    def validate_optional_name(cls, v: str | None) -> str | None:
        return None if v is None else _strip_required(v, "Name", 1)

    @field_validator("registration_number")
    @classmethod
    def validate_optional_reg(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return StudentBase.validate_registration_number(v)

    @field_validator("email")
    @classmethod
    def normalize_optional_email(cls, v: EmailStr | None) -> str | None:
        return None if v is None else str(v).strip().lower()

    @field_validator("gender")
    @classmethod
    def validate_optional_gender(cls, v: str | None) -> str | None:
        return None if v is None else StudentBase.validate_gender(v)

    @field_validator("date_of_birth")
    @classmethod
    def validate_optional_dob(cls, v: date | None) -> date | None:
        return None if v is None else StudentBase.validate_dob(v)

    @field_validator("phone_number")
    @classmethod
    def validate_optional_phone(cls, v: str | None) -> str | None:
        return None if v is None else StudentBase.validate_phone(v)

    @field_validator("address", "department", "academic_year")
    @classmethod
    def validate_optional_text(cls, v: str | None) -> str | None:
        return None if v is None else _strip_required(v, "Field", 2)


class StudentResponse(StudentBase):
    """Serialized student profile with enrolled courses."""

    id: int
    user_id: int | None = None
    created_at: datetime
    updated_at: datetime
    courses: list[CourseSummary] = []

    model_config = ConfigDict(from_attributes=True)


class StudentListResponse(BaseModel):
    """Paginated student listing response."""

    total: int
    skip: int
    limit: int
    items: list[StudentResponse]
