from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.student import Student
from app.schemas.student import StudentCreate, StudentUpdate


def get_student_by_id(db: Session, student_id: int) -> Student | None:
    stmt = (
        select(Student)
        .options(selectinload(Student.courses))
        .where(Student.id == student_id)
    )
    return db.scalar(stmt)


def get_student_by_reg_number(db: Session, registration_number: str) -> Student | None:
    stmt = select(Student).where(
        Student.registration_number == registration_number.strip().upper()
    )
    return db.scalar(stmt)


def get_student_by_email(db: Session, email: str) -> Student | None:
    stmt = select(Student).where(Student.email == email.strip().lower())
    return db.scalar(stmt)


def get_student_by_user_id(db: Session, user_id: int) -> Student | None:
    stmt = (
        select(Student)
        .options(selectinload(Student.courses))
        .where(Student.user_id == user_id)
    )
    return db.scalar(stmt)


def list_students(
    db: Session,
    skip: int = 0,
    limit: int = 50,
    search: str | None = None,
    department: str | None = None,
    academic_year: str | None = None,
    gender: str | None = None,
) -> tuple[list[Student], int]:
    """Return filtered students and total matching count."""
    filters = []
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Student.first_name.ilike(pattern),
                Student.last_name.ilike(pattern),
                Student.registration_number.ilike(pattern),
                Student.email.ilike(pattern),
            )
        )
    if department:
        filters.append(Student.department.ilike(f"%{department.strip()}%"))
    if academic_year:
        filters.append(Student.academic_year.ilike(f"%{academic_year.strip()}%"))
    if gender:
        filters.append(func.lower(Student.gender) == gender.strip().lower())

    count_stmt = select(func.count(Student.id)).where(*filters)
    total = int(db.scalar(count_stmt) or 0)

    data_stmt = (
        select(Student)
        .options(selectinload(Student.courses))
        .where(*filters)
        .order_by(Student.id.desc())
        .offset(skip)
        .limit(limit)
    )
    items = list(db.scalars(data_stmt).all())
    return items, total


def create_student(db: Session, payload: StudentCreate) -> Student:
    student = Student(**payload.model_dump())
    db.add(student)
    db.commit()
    return get_student_by_id(db, student.id)  # type: ignore[return-value]


def update_student(db: Session, student: Student, payload: StudentUpdate) -> Student:
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(student, field, value)
    db.commit()
    return get_student_by_id(db, student.id)  # type: ignore[return-value]


def delete_student(db: Session, student: Student) -> None:
    db.delete(student)
    db.commit()
