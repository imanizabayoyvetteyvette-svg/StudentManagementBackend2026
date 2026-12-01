# Student Management Backend System

A FastAPI + MySQL + SQLAlchemy + Alembic backend service for managing users, students, and courses with JWT authentication and role-based access control (`admin`, `student`).

## Project Structure

```text
backend/
├── app/
│   ├── crud/
│   │   ├── course.py
│   │   ├── student.py
│   │   └── user.py
│   ├── models/
│   │   ├── course.py
│   │   ├── student.py
│   │   └── user.py
│   ├── routers/
│   │   ├── auth.py
│   │   ├── courses.py
│   │   ├── students.py
│   │   └── users.py
│   ├── schemas/
│   │   ├── auth.py
│   │   ├── course.py
│   │   ├── student.py
│   │   └── user.py
│   ├── services/
│   │   ├── auth_service.py
│   │   ├── course_service.py
│   │   └── student_service.py
│   └── utils/
│       ├── dependencies.py
│       └── security.py
├── migrations/
│   ├── versions/
│   │   └── 0001_initial_schema.py
│   ├── env.py
│   └── script.py.mako
├── tests/
│   ├── conftest.py
│   ├── test_auth.py
│   ├── test_courses.py
│   └── test_students.py
├── .env.example
├── .gitignore
├── alembic.ini
├── config.py
├── database.py
├── main.py
├── requirements.txt
└── run.py
```

## 1. Install Dependencies

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## 2. Create MySQL Database

Log into MySQL and create the database without touching existing databases:

```sql
CREATE DATABASE IF NOT EXISTS student_management_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

## 3. Configure `.env`

Copy `.env.example` to `.env` and fill in your local MySQL password and JWT secret:

```bash
cp .env.example .env
```

Example `.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=student_management_db
SECRET_KEY=replace_with_strong_random_secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ORIGINS=*
```

## 4. Run Database Migrations (Alembic)

```bash
alembic upgrade head
```

To generate a new migration after changing models:

```bash
alembic revision --autogenerate -m "describe change"
alembic upgrade head
```

## 5. Run the Backend Server

```bash
python -m uvicorn app.main:app --reload
# or
python run.py
```

## 6. API Documentation

- **Swagger UI**: http://127.0.0.1:8000/docs (also http://127.0.0.1:8000/api/docs)
- **ReDoc**: http://127.0.0.1:8000/api/redoc
- **Health Check**: http://127.0.0.1:8000/health (also http://127.0.0.1:8000/api/health)

## 7. Run Automated Tests

```bash
pytest -v
```
