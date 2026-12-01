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

    # Register student and enroll in course
    student_res = client.post("/api/students/", json=SAMPLE_STUDENT, headers=admin_headers)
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

    # Student courses endpoint reflects enrollment
    student_courses = client.get(f"/api/students/{student_id}/courses", headers=student_headers)
    assert student_courses.status_code == 200
    assert len(student_courses.json()) == 1
    assert student_courses.json()[0]["course_code"] == "CSC301"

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
