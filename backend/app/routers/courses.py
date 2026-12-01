from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.crud import course as course_crud
from app.models.user import User
from app.schemas.course import (
    CourseCreate,
    CourseListResponse,
    CourseResponse,
    CourseUpdate,
    EnrollmentRequest,
    MessageResponse,
)
from app.services import course_service
from app.utils.dependencies import require_admin, require_authenticated
from database import get_db

router = APIRouter()


@router.post(
    "/",
    response_model=CourseResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new course (Administrator only)",
)
def create_course(
    payload: CourseCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.create_course_record(db, payload)
    return CourseResponse.model_validate(course)


@router.get(
    "/",
    response_model=CourseListResponse,
    status_code=status.HTTP_200_OK,
    summary="Get all courses with optional search and department filter",
)
def get_courses(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    search: str | None = Query(
        default=None,
        description="Search by course code, title, or instructor",
    ),
    department: str | None = Query(default=None, description="Filter by department"),
    _: User = Depends(require_authenticated),
    db: Session = Depends(get_db),
) -> CourseListResponse:
    items, total = course_crud.list_courses(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        department=department,
    )
    return CourseListResponse(
        total=total,
        skip=skip,
        limit=limit,
        items=[CourseResponse.model_validate(c) for c in items],
    )


@router.get(
    "/{course_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
    summary="Get a course by ID",
)
def get_course(
    course_id: int,
    _: User = Depends(require_authenticated),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.get_course_or_404(db, course_id)
    return CourseResponse.model_validate(course)


@router.put(
    "/{course_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
    summary="Update a course (Administrator only)",
)
def update_course(
    course_id: int,
    payload: CourseUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.update_course_record(db, course_id, payload)
    return CourseResponse.model_validate(course)


@router.delete(
    "/{course_id}",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete a course (Administrator only)",
)
def delete_course(
    course_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    course_service.remove_course(db, course_id)
    return MessageResponse(message=f"Course {course_id} deleted successfully.")


@router.post(
    "/{course_id}/enroll",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
    summary="Assign a student to a course (Administrator only)",
)
def enroll_student(
    course_id: int,
    payload: EnrollmentRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.assign_student(db, course_id, payload.student_id)
    return CourseResponse.model_validate(course)


@router.post(
    "/{course_id}/students/{student_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
    summary="Assign a student to a course via path parameter (Administrator only)",
)
def assign_student_to_course(
    course_id: int,
    student_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.assign_student(db, course_id, student_id)
    return CourseResponse.model_validate(course)


@router.delete(
    "/{course_id}/students/{student_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
    summary="Unassign a student from a course (Administrator only)",
)
def remove_student_from_course(
    course_id: int,
    student_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.unassign_student(db, course_id, student_id)
    return CourseResponse.model_validate(course)
