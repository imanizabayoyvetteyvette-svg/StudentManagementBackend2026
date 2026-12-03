from fastapi.testclient import TestClient

from tests.test_students import SAMPLE_STUDENT


def test_course_crud_and_student_enrollment(
    client: TestClient,
    admin_headers: dict[str, str],
    student_headers: dict[str, str],
):
    course_payload = {
        "course_code": "CSC301",
        "title": "Database Management Systems",
        "description": "Relational modeling, SQL, indexing, and transactions.",
        "credits": 4,
        "department": "Computer Science",
        "instructor": "Dr. Samuel N.",
    }

    # Student role cannot create courses
    assert (
        client.post("/api/courses/", json=course_payload, headers=student_headers).status_code
        == 403
    )

    # Admin creates course
    create_res = client.post("/api/courses/", json=course_payload, headers=admin_headers)
    assert create_res.status_code == 201, create_res.text
    course_id = create_res.json()["id"]

    # Duplicate course code rejected
    assert (
        client.post("/api/courses/", json=course_payload, headers=admin_headers).status_code == 409
    )

    # List and search courses
    list_res = client.get("/api/courses/?search=Database", headers=student_headers)
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # Update course
    upd_res = client.put(
        f"/api/courses/{course_id}",
        json={"credits": 5, "instructor": "Prof. Samuel N."},
        headers=admin_headers,
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["credits"] == 5

    # Register student linked to jane.student@school.edu and enroll in course
    linked_student_payload = {**SAMPLE_STUDENT, "email": "jane.student@school.edu"}
    student_res = client.post("/api/students/", json=linked_student_payload, headers=admin_headers)
    assert student_res.status_code == 201
    student_id = student_res.json()["id"]

    enroll_res = client.post(
        f"/api/courses/{course_id}/enroll",
        json={"student_id": student_id},
        headers=admin_headers,
    )
    assert enroll_res.status_code == 200
    assert len(enroll_res.json()["students"]) == 1
    assert enroll_res.json()["students"][0]["registration_number"] == "REG-2026-001"

    # Duplicate enrollment rejected
    dup_enroll = client.post(
        f"/api/courses/{course_id}/students/{student_id}",
        headers=admin_headers,
    )
    assert dup_enroll.status_code == 409

    # Student can view their own courses endpoint
    student_courses = client.get(f"/api/students/{student_id}/courses", headers=student_headers)
    assert student_courses.status_code == 200
    assert len(student_courses.json()) == 1
    assert student_courses.json()[0]["course_code"] == "CSC301"

    # Student cannot enroll themselves or other students
    assert (
        client.post(
            f"/api/courses/{course_id}/enroll",
            json={"student_id": student_id},
            headers=student_headers,
        ).status_code
        == 403
    )

    # Unenroll student
    unenroll_res = client.delete(
        f"/api/courses/{course_id}/students/{student_id}",
        headers=admin_headers,
    )
    assert unenroll_res.status_code == 200
    assert len(unenroll_res.json()["students"]) == 0

    # Delete course
    del_res = client.delete(f"/api/courses/{course_id}", headers=admin_headers)
    assert del_res.status_code == 200
    assert client.get(f"/api/courses/{course_id}", headers=admin_headers).status_code == 404


def test_teacher_course_permissions_and_student_pii_masking(
    client: TestClient,
    admin_headers: dict[str, str],
    student_headers: dict[str, str],
    teacher_user_and_headers: tuple[dict, dict[str, str]],
):
    teacher_user, teacher_headers = teacher_user_and_headers

    # Student cannot list teachers; staff can
    assert client.get("/api/users/teachers", headers=student_headers).status_code == 403
    teachers_res = client.get("/api/users/teachers", headers=teacher_headers)
    assert teachers_res.status_code == 200
    assert len(teachers_res.json()) == 1

    # Admin creates two courses: one assigned to teacher_user, one unassigned
    c1 = client.post(
        "/api/courses/",
        headers=admin_headers,
        json={
            "course_code": "CSC401",
            "title": "Distributed Systems",
            "credits": 4,
            "department": "Computer Science",
            "teacher_id": teacher_user["id"],
        },
    ).json()
    c2 = client.post(
        "/api/courses/",
        headers=admin_headers,
        json={
            "course_code": "CSC402",
            "title": "Compilers",
            "credits": 3,
            "department": "Computer Science",
        },
    ).json()

    # Register two students: one linked to jane.student@school.edu, one unrelated
    s1 = client.post(
        "/api/students/",
        headers=admin_headers,
        json={**SAMPLE_STUDENT, "email": "jane.student@school.edu"},
    ).json()
    s2 = client.post(
        "/api/students/",
        headers=admin_headers,
        json={
            **SAMPLE_STUDENT,
            "registration_number": "REG-2026-099",
            "email": "other.student@school.edu",
        },
    ).json()

    # Teacher can enroll in assigned course c1, but NOT in unassigned course c2
    assert (
        client.post(
            f"/api/courses/{c1['id']}/enroll",
            json={"student_id": s1["id"]},
            headers=teacher_headers,
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/courses/{c2['id']}/enroll",
            json={"student_id": s1["id"]},
            headers=teacher_headers,
        ).status_code
        == 403
    )

    # Admin also enrolls s2 in c1
    assert (
        client.post(
            f"/api/courses/{c1['id']}/enroll",
            json={"student_id": s2["id"]},
            headers=admin_headers,
        ).status_code
        == 200
    )

    # When Student views c1, they only see their own student summary (s1), not s2
    student_course_view = client.get(f"/api/courses/{c1['id']}", headers=student_headers)
    assert student_course_view.status_code == 200
    visible_ids = [s["id"] for s in student_course_view.json()["students"]]
    assert visible_ids == [s1["id"]]
