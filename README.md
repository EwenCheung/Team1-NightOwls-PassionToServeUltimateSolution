# Running the app

For production deployment of all three services, see
[docs/vercel-deployment.md](docs/vercel-deployment.md).

## Windows: one-click

Double-click `run.bat` in the repo root — it opens a backend and a frontend terminal and runs `npm install && npm start`/`npm run dev` in each.

## Mac/Linux, or manual: three processes, each in its own terminal tab, from the repo root

### 1. Backend (Express + Postgres/Supabase) — port 3000

```bash
cd backend
npm install
npm start
```

### 2. Frontend (Vue + Vite) — port 5173

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

### 3. AI teacher service (FastAPI, Python) — port 8000

Only needed for the AI Teacher chat and AI Notes generation on course pages; the rest of the app works without it.

First time only:

```bash
cd ai_teacher_service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cd ..
```

Every time after (run from the repo root — `main.py` imports itself as the `ai_teacher_service` package):

```bash
source ai_teacher_service/.venv/bin/activate
uvicorn ai_teacher_service.main:app --reload --port 8000
```

## Notes

- Start the backend before the frontend — the frontend calls it on load.
- `run.bat` only starts the backend and frontend, not the AI teacher service.
