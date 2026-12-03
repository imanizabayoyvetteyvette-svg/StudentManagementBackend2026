from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.crud import course as course_crud
from app.models.course import Course
from app.models.user import User, UserRole
from app.schemas.course import (
    CourseCreate,
    CourseListResponse,
    CourseResponse,
    CourseUpdate,
    EnrollmentRequest,
    MessageResponse,
)
from app.services import course_service
from app.utils.dependencies import require_admin, require_authenticated, require_staff
from database import get_db

router = APIRouter()


def _serialize_course_for_user(course: Course, current_user: User) -> CourseResponse:
    """Hide other students' personal summaries when viewed by a Student user."""
    response = CourseResponse.model_validate(course)
    if current_user.role == UserRole.STUDENT:
        own_student_id = current_user.student_profile.id if current_user.student_profile else None
        response.students = [s for s in response.students if own_student_id and s.id == own_student_id]
    return response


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
    summary="Get all courses with optional search, department, and teacher filter",
)
def get_courses(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    search: str | None = Query(
        default=None,
        description="Search by course code, title, or instructor",
    ),
    department: str | None = Query(default=None, description="Filter by department"),
    teacher_id: int | None = Query(default=None, description="Filter by assigned teacher user ID"),
    assigned_to_me: bool = Query(default=False, description="Only return courses assigned to current teacher"),
    current_user: User = Depends(require_authenticated),
    db: Session = Depends(get_db),
) -> CourseListResponse:
    effective_teacher_id = current_user.id if assigned_to_me else teacher_id
    items, total = course_crud.list_courses(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        department=department,
        teacher_id=effective_teacher_id,
    )
    return CourseListResponse(
        total=total,
        skip=skip,
        limit=limit,
        items=[_serialize_course_for_user(c, current_user) for c in items],
    )


@router.get(
    "/{course_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
    summary="Get a course by ID",
)
def get_course(
    course_id: int,
    current_user: User = Depends(require_authenticated),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.get_course_or_404(db, course_id)
    return _serialize_course_for_user(course, current_user)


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
    summary="Assign a student to a course (Admin or assigned Teacher)",
)
def enroll_student(
    course_id: int,
    payload: EnrollmentRequest,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.assign_student(db, course_id, payload.student_id, acting_user=current_user)
    return CourseResponse.model_validate(course)


@router.post(
    "/{course_id}/students/{student_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
    summary="Assign a student to a course via path parameter (Admin or assigned Teacher)",
)
def assign_student_to_course(
    course_id: int,
    student_id: int,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.assign_student(db, course_id, student_id, acting_user=current_user)
    return CourseResponse.model_validate(course)


@router.delete(
    "/{course_id}/students/{student_id}",
    response_model=CourseResponse,
    status_code=status.HTTP_200_OK,
    summary="Unassign a student from a course (Admin or assigned Teacher)",
)
def remove_student_from_course(
    course_id: int,
    student_id: int,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = course_service.unassign_student(db, course_id, student_id, acting_user=current_user)
    return CourseResponse.model_validate(course)
