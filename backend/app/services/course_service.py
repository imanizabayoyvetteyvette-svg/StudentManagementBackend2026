from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.crud import course as course_crud
from app.models.course import Course
from app.schemas.course import CourseCreate, CourseUpdate
from app.services.student_service import get_student_or_404


def create_course_record(db: Session, payload: CourseCreate) -> Course:
    """Create a new course if course_code is unique."""
    if course_crud.get_course_by_code(db, payload.course_code):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Course code '{payload.course_code}' already exists.",
        )
    return course_crud.create_course(db, payload)


def get_course_or_404(db: Session, course_id: int) -> Course:
    course = course_crud.get_course_by_id(db, course_id)
    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Course with ID {course_id} not found.",
        )
    return course


def update_course_record(db: Session, course_id: int, payload: CourseUpdate) -> Course:
    course = get_course_or_404(db, course_id)
    if payload.course_code is not None and payload.course_code != course.course_code:
        existing = course_crud.get_course_by_code(db, payload.course_code)
        if existing and existing.id != course.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Course code '{payload.course_code}' already exists.",
            )
    return course_crud.update_course(db, course, payload)


def remove_course(db: Session, course_id: int) -> None:
    course = get_course_or_404(db, course_id)
    course_crud.delete_course(db, course)


def assign_student(db: Session, course_id: int, student_id: int) -> Course:
    course = get_course_or_404(db, course_id)
    student = get_student_or_404(db, student_id)
    if student in course.students:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Student {student_id} is already enrolled in course {course.course_code}.",
        )
    return course_crud.enroll_student_in_course(db, course, student)


def unassign_student(db: Session, course_id: int, student_id: int) -> Course:
    course = get_course_or_404(db, course_id)
    student = get_student_or_404(db, student_id)
    if student not in course.students:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student {student_id} is not enrolled in course {course.course_code}.",
        )
    return course_crud.remove_student_from_course(db, course, student)
