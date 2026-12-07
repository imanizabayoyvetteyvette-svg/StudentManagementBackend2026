from fastapi.testclient import TestClient

SAMPLE_STUDENT = {
    "first_name": "John",
    "last_name": "Doe",
    "registration_number": "REG-2026-001",
    "email": "john.doe@student.edu",
    "gender": "Male",
    "date_of_birth": "2004-05-15",
    "phone_number": "+250788123456",
    "address": "KG 123 St, Kigali",
    "department": "Computer Science",
    "academic_year": "Year 2",
}


def test_student_crud_search_and_filter(
    client: TestClient,
    admin_headers: dict[str, str],
    student_headers: dict[str, str],
    teacher_user_and_headers: tuple[dict, dict[str, str]],
):
    teacher_user, teacher_headers = teacher_user_and_headers

    # Unauthenticated access is blocked
    assert client.get("/api/students/").status_code == 401

    # Student role cannot create a student or browse all students
    forbidden_res = client.post("/api/students/", json=SAMPLE_STUDENT, headers=student_headers)
    assert forbidden_res.status_code == 403
    assert client.get("/api/students/", headers=student_headers).status_code == 403

    # Admin creates a student
    create_res = client.post("/api/students/", json=SAMPLE_STUDENT, headers=admin_headers)
    assert create_res.status_code == 201, create_res.text
    created = create_res.json()
    student_id = created["id"]
    assert created["registration_number"] == "REG-2026-001"

    # Duplicate registration number is prevented
    dup_reg_payload = {**SAMPLE_STUDENT, "email": "another@student.edu"}
    dup_res = client.post("/api/students/", json=dup_reg_payload, headers=admin_headers)
    assert dup_res.status_code == 409

    # Register a second student (linked automatically to jane.student@school.edu)
    second_payload = {
        "first_name": "Jane",
        "last_name": "Student",
        "registration_number": "REG-2026-002",
        "email": "jane.student@school.edu",
        "gender": "Female",
        "date_of_birth": "2005-02-10",
        "phone_number": "+250788654321",
        "address": "KN 45 Ave, Kigali",
        "department": "Software Engineering",
        "academic_year": "Year 1",
    }
    res2 = client.post("/api/students/", json=second_payload, headers=admin_headers)
    assert res2.status_code == 201
    jane_student_id = res2.json()["id"]

    # Student can view their own /me profile, but cannot view another student's profile
    me_student = client.get("/api/students/me", headers=student_headers)
    assert me_student.status_code == 200
    assert me_student.json()["id"] == jane_student_id
    assert client.get(f"/api/students/{student_id}", headers=student_headers).status_code == 403

    # Teacher initially has 0 assigned students until a course with this teacher has an enrolled student
    assert client.get("/api/students/", headers=teacher_headers).json()["total"] == 0
    assert client.get(f"/api/students/{student_id}", headers=teacher_headers).status_code == 403

    # Admin creates a course assigned to teacher and enrolls student_id
    course_res = client.post(
        "/api/courses/",
        headers=admin_headers,
        json={
            "course_code": "SWE201",
            "title": "Software Design",
            "credits": 3,
            "department": "Software Engineering",
            "teacher_id": teacher_user["id"],
        },
    )
    assert course_res.status_code == 201
    course_id = course_res.json()["id"]
    assert client.post(
        f"/api/courses/{course_id}/enroll",
        json={"student_id": student_id},
        headers=teacher_headers,
    ).status_code == 200

    # Teacher now sees assigned student and can update permitted student fields
    teacher_list = client.get("/api/students/", headers=teacher_headers)
    assert teacher_list.status_code == 200
    assert teacher_list.json()["total"] == 1
    assert teacher_list.json()["items"][0]["id"] == student_id
    assert (
        client.put(
            f"/api/students/{student_id}",
            json={"phone_number": "+250788111222"},
            headers=teacher_headers,
        ).status_code
        == 200
    )
    # Teacher cannot delete students or update unassigned students
    assert client.delete(f"/api/students/{student_id}", headers=teacher_headers).status_code == 403
    assert (
        client.put(
            f"/api/students/{jane_student_id}",
            json={"phone_number": "+250788111222"},
            headers=teacher_headers,
        ).status_code
        == 403
    )

    # Admin retrieves all students
    list_res = client.get("/api/students/", headers=admin_headers)
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 2

    # Search by registration number and by name
    search_reg = client.get("/api/students/?search=REG-2026-002", headers=admin_headers)
    assert search_reg.status_code == 200
    assert search_reg.json()["total"] == 1
    assert search_reg.json()["items"][0]["first_name"] == "Jane"

    search_name = client.get("/api/students/?search=John", headers=admin_headers)
    assert search_name.json()["total"] == 1

    # Filter by department and academic year
    filtered = client.get(
        "/api/students/?department=Software%20Engineering&academic_year=Year%201",
        headers=admin_headers,
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1

    # Get by ID
    get_one = client.get(f"/api/students/{student_id}", headers=admin_headers)
    assert get_one.status_code == 200
    assert get_one.json()["email"] == "john.doe@student.edu"

    # Update student
    update_res = client.put(
        f"/api/students/{student_id}",
        json={"academic_year": "Year 3", "phone_number": "+250788999000"},
        headers=admin_headers,
    )
    assert update_res.status_code == 200
    assert update_res.json()["academic_year"] == "Year 3"

    # Student role cannot delete
    assert client.delete(f"/api/students/{student_id}", headers=student_headers).status_code == 403

    # Admin deletes student
    del_res = client.delete(f"/api/students/{student_id}", headers=admin_headers)
    assert del_res.status_code == 200
    assert client.get(f"/api/students/{student_id}", headers=admin_headers).status_code == 404


def test_student_validation_rejects_invalid_inputs(
    client: TestClient,
    admin_headers: dict[str, str],
):
    invalid_payload = {
        **SAMPLE_STUDENT,
        "gender": "UnknownValue",
        "date_of_birth": "2099-01-01",
        "phone_number": "123",
    }
    res = client.post("/api/students/", json=invalid_payload, headers=admin_headers)
    assert res.status_code == 422


def test_student_me_links_by_matching_email(
    client: TestClient,
    admin_headers: dict[str, str],
    student_headers: dict[str, str],
):
    # Create student profile matching Jane Student's email (jane.student@school.edu)
    profile_payload = {
        **SAMPLE_STUDENT,
        "first_name": "Jane",
        "last_name": "Student",
        "registration_number": "REG-2026-JANE",
        "email": "jane.student@school.edu",
    }
    res = client.post("/api/students/", json=profile_payload, headers=admin_headers)
    assert res.status_code == 201

    me_res = client.get("/api/students/me", headers=student_headers)
    assert me_res.status_code == 200
    assert me_res.json()["registration_number"] == "REG-2026-JANE"
