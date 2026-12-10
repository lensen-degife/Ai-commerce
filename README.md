# Ethio Sub Market

Monorepo containing the FastAPI + SQLite backend and the Next.js frontend.

## Structure

- `backend/` — FastAPI API, Telegram parser/ingestor, scoring engine, SQLite DB, and pytest suite.
- `frontend/` — Next.js (App Router, Tailwind CSS, light mode) web app.

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload
```
Runs at `http://127.0.0.1:8000` (docs at `/docs`).

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```
Runs at `http://localhost:3000`.
