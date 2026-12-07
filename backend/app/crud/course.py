from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.course import Course
from app.models.student import Student
from app.schemas.course import CourseCreate, CourseUpdate


def get_course_by_id(db: Session, course_id: int) -> Course | None:
    stmt = (
        select(Course)
        .options(selectinload(Course.students), selectinload(Course.teacher))
        .where(Course.id == course_id)
    )
    return db.scalar(stmt)


def get_course_by_code(db: Session, course_code: str) -> Course | None:
    stmt = select(Course).where(Course.course_code == course_code.strip().upper())
    return db.scalar(stmt)


def list_courses(
    db: Session,
    skip: int = 0,
    limit: int = 50,
    search: str | None = None,
    department: str | None = None,
    teacher_id: int | None = None,
) -> tuple[list[Course], int]:
    """Return filtered courses and total matching count."""
    filters = []
    if teacher_id is not None:
        filters.append(Course.teacher_id == teacher_id)
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Course.course_code.ilike(pattern),
                Course.title.ilike(pattern),
                Course.instructor.ilike(pattern),
            )
        )
    if department:
        filters.append(Course.department.ilike(f"%{department.strip()}%"))

    count_stmt = select(func.count(Course.id)).where(*filters)
    total = int(db.scalar(count_stmt) or 0)

    data_stmt = (
        select(Course)
        .options(selectinload(Course.students), selectinload(Course.teacher))
        .where(*filters)
        .order_by(Course.id.desc())
        .offset(skip)
        .limit(limit)
    )
    items = list(db.scalars(data_stmt).all())
    return items, total


def create_course(db: Session, payload: CourseCreate) -> Course:
    course = Course(**payload.model_dump())
    db.add(course)
    db.commit()
    return get_course_by_id(db, course.id)  # type: ignore[return-value]


def update_course(db: Session, course: Course, payload: CourseUpdate) -> Course:
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(course, field, value)
    db.commit()
    return get_course_by_id(db, course.id)  # type: ignore[return-value]


def delete_course(db: Session, course: Course) -> None:
    db.delete(course)
    db.commit()


def enroll_student_in_course(db: Session, course: Course, student: Student) -> Course:
    if student not in course.students:
        course.students.append(student)
        db.commit()
    return get_course_by_id(db, course.id)  # type: ignore[return-value]


def remove_student_from_course(db: Session, course: Course, student: Student) -> Course:
    if student in course.students:
        course.students.remove(student)
        db.commit()
    return get_course_by_id(db, course.id)  # type: ignore[return-value]
