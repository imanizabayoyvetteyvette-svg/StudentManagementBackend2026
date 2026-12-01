# studentmanagementbackend

Full-stack Student Management System combining a **FastAPI + MySQL + SQLAlchemy + Alembic** backend in [`backend/`](./backend) with an **Expo React Native** mobile/web frontend in [`src/`](./src).

## Backend Setup (`backend/`)

See [backend/README.md](./backend/README.md) for full details. Quick start:

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your MySQL password and JWT SECRET_KEY
alembic upgrade head
python run.py
```

- Swagger UI: http://127.0.0.1:8000/api/docs
- ReDoc: http://127.0.0.1:8000/api/redoc
- Tests: `python -m pytest -v`

## Frontend Setup (Expo)

```bash
npm install
cp .env.example .env
npx expo start
```
