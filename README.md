# StudentManagementBackend2026

Full-stack **Student Management System** combining a **FastAPI + MySQL + SQLAlchemy + Alembic** backend in [`backend/`](./backend) with an **Expo React Native** mobile/web frontend in [`src/`](./src).

---

## Features

- **JWT Authentication & Security**: Bcrypt password hashing, signed JWT tokens (`PyJWT`), OAuth2 Swagger integration, and automatic 401/expired-session handling in Axios.
- **Role-Based Access Control (RBAC)**:
  - **Admin**: Manage users & teachers, register/edit/delete students, create/edit/delete courses, assign teachers & students, and inspect live MySQL system statistics.
  - **Teacher**: View assigned courses, view & update students enrolled in their assigned courses, and manage enrollments in their assigned courses.
  - **Student**: View personal academic profile, view enrolled courses, browse course catalog, and update own account/password.
- **13 Expo React Native Screens**: Welcome, Login, Register, Role-aware Dashboard, Student Management, Add Student, Edit Student, Student Details, Course Management, Course Details, Course Enrollment, User Management (Admin), Profile, and Settings (with runtime API URL testing).

---

## 1. Backend Setup (`backend/`)

### Prerequisites
- Python 3.11+
- MySQL 8.0+ running locally (database `student_management_db`)

### Installation & Database Migration

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your MySQL password and a strong SECRET_KEY
alembic upgrade head
```

### Run the Backend (LAN-accessible for Physical Android Phones)

```bash
cd backend
.\.venv\Scripts\Activate.ps1
python run.py
# or:
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- **Swagger UI**: `http://127.0.0.1:8000/docs` (or `http://127.0.0.1:8000/api/docs`)
- **ReDoc**: `http://127.0.0.1:8000/api/redoc`
- **Health Check**: `http://127.0.0.1:8000/health`

### Run Backend Tests

```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

---

## 2. Frontend Setup (Expo React Native)

```bash
npm install
cp .env.example .env
```

### Connecting a Physical Android Phone (Important)

Do **not** use `localhost` or `127.0.0.1` in `.env` when testing on a physical phone:

1. Find your computer's local Wi-Fi IPv4 address (`ipconfig` on Windows, e.g. `172.23.166.194`).
2. Ensure your phone and computer are on the **same Wi-Fi network**, and Windows Firewall allows inbound TCP port `8000` (and `8081` for Metro).
3. Set `.env` in the project root:
   ```env
   EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:8000/api
   ```
   (You can also change and test the API URL at runtime inside the app's **Settings** screen.)
4. Start Expo:
   ```bash
   npx expo start
   ```
5. Scan the QR code with **Expo Go** on your Android phone.

---

## 3. API Endpoints Summary

- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `POST /token`, `GET /me`
- **Users (`/api/users`)**: `GET /me`, `PUT /me`, `GET /teachers`, `GET /`, `POST /`, `GET /{user_id}`, `PUT /{user_id}`, `DELETE /{user_id}`
- **Students (`/api/students`)**: `POST /`, `GET /`, `GET /me`, `GET /{student_id}`, `PUT /{student_id}`, `DELETE /{student_id}`, `GET /{student_id}/courses`
- **Courses (`/api/courses`)**: `POST /`, `GET /`, `GET /{course_id}`, `PUT /{course_id}`, `DELETE /{course_id}`, `POST /{course_id}/enroll`, `POST /{course_id}/students/{student_id}`, `DELETE /{course_id}/students/{student_id}`
- **System (`/api/system`)**: `GET /info` (Admin)
- **Health**: `GET /`, `GET /health`, `GET /api/health`
