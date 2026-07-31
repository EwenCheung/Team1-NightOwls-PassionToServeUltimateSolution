# AI Teacher (YouTube-based) — Implemented

## Summary

Beneficiaries browse a system-curated list of courses (one seeded demo video for now) and pick one to watch. Alongside the embedded YouTube video, an AI teacher explains the content conversationally — proactively when the video is paused or ends, and on-demand when the beneficiary types a question — in a language they choose. This is the first working slice of the Beneficiary AI-teacher selling point from the root `CLAUDE.md`.

## How it works

```mermaid
sequenceDiagram
    participant B as Beneficiary (browser)
    participant V as Vue (AiTeacher.vue)
    participant E as Express (proxy route)
    participant P as Python service (FastAPI)
    participant Y as YouTube (captions + IFrame API)
    participant O as OpenAI

    B->>V: Open /aiteacher, pick a course
    V->>E: GET /beneficiary/ai-teacher/courses
    E->>P: GET /courses
    P-->>E: seeded course list
    E-->>V: course list
    V->>V: navigate to /aiteacher/:courseId

    V->>E: POST /beneficiary/ai-teacher/transcript
    E->>P: POST /transcript { youtubeVideoId }
    P->>Y: fetch captions (youtube-transcript-api)
    Y-->>P: timestamped caption lines
    P-->>E: transcript
    E-->>V: transcript
    V->>Y: load YouTube IFrame player

    B->>V: pause / end / ask a question
    V->>V: canTriggerProactivePause() / buildChatPayload()
    V->>E: POST /beneficiary/ai-teacher/chat
    E->>P: POST /chat { transcript slice, history, trigger, language }
    P->>O: chat completion (system prompt built from transcript)
    O-->>P: reply
    P-->>E: { reply }
    E-->>V: { reply }
    V-->>B: reply shown in chat, labeled "AI Teacher"
```

The whole thing is stateless server-side: the Vue component holds the transcript and conversation history in memory and sends the relevant slice with every `/chat` call. Nothing is written to a database — refreshing the page loses the conversation, by design for this slice.

## What changed

**Python (`ai_teacher_service/`, new)**
- `courses.py` — seeded course catalog (currently one placeholder demo video; swap for real Passion to Serve content once an operator-facing catalog exists).
- `transcript.py` — wraps `youtube-transcript-api` (`YouTubeTranscriptApi().fetch(video_id).to_raw_data()`), raising `NoCaptionsError` / `VideoNotFoundError` for the two expected failure modes.
- `chat.py` — transcript windowing, prompt construction per trigger type (`question` / `proactive_pause` / `proactive_end`), and the OpenAI call (`get_openai_client()` reads `OPENAI_API_KEY` lazily, so importing the module never requires it).
- `main.py` — FastAPI app wiring `GET /courses`, `POST /transcript`, `POST /chat`; loads `ai_teacher_service/.env` on startup.
- `tests/` — 19 pytest tests covering all of the above, all external calls (YouTube, OpenAI) mocked via `monkeypatch`.

**Express (`backend/`)**
- `controllers/beneficiary/ai-teacher.controller.js` — thin proxy (`forward()`) that calls the Python service with native `fetch` and passes the status/body straight through; returns `502 { error: "ai_unavailable" }` if the Python service is unreachable.
- `routes/beneficiary/ai-teacher.route.js` — mounted at `/beneficiary/ai-teacher` in `beneficiary.route.js`, so it automatically inherits `requireAuth("beneficiary")`.
- `controllers/beneficiary/ai-teacher.controller.test.js` — 4 tests using Node's built-in test runner (`node --test`, added as `backend`'s first test script) with a mocked `global.fetch`.

**Frontend (`frontend/`)**
- `pages/Beneficiary/aiTeacher/logic.js` — pure functions: `canTriggerProactivePause()` (30s cooldown) and `buildChatPayload()` (per-trigger request shape + validation). 8 vitest tests.
- `pages/Beneficiary/aiTeacher/client.js` — minimal fetch wrapper returning `{status, data}` for all three endpoints, used instead of the shared `apiClient` (which throws away the JSON body on non-2xx responses — this feature needs `422`/`502` bodies to pick the right UI state). 3 vitest tests.
- `pages/Beneficiary/AiTeacherCourseList.vue` — course list page (`/aiteacher`).
- `pages/Beneficiary/AiTeacher.vue` — player + chat page (`/aiteacher/:courseId`), using the native YouTube IFrame Player API for pause/end events.
- `router/index.js` — two new routes, `aiteacher` and `aiteacherplayer`, both `{ requiresAuth: true, role: 'beneficiary' }`.
- `vitest.config.js`, `vitest` dev dependency, `"test": "vitest run"` script — first test runner in this package.

## Running it locally

1. `ai_teacher_service/`: `python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt`. Copy `.env.example` to `.env` and set `OPENAI_API_KEY` (same value as `backend/.env`). Run from the **repo root**: `uvicorn ai_teacher_service.main:app --reload --port 8000`.
2. `backend/`: `npm install && npm start` (as before — no new env vars required unless the Python service runs on a non-default host/port, in which case set `AI_TEACHER_SERVICE_URL`).
3. `frontend/`: `npm install && npm run dev`. With `AUTH_DISABLED=true` in `backend/.env`, no login is needed to reach `/aiteacher`.

Verified end-to-end manually: `/courses`, `/transcript` (real captions pulled for the seeded demo video), and `/chat` (real OpenAI reply) all confirmed working against the running Python service and through the Express proxy (which correctly returns `401` without a session when `AUTH_DISABLED` is off, same as every other beneficiary route). Browser-level UI verification (clicking through the actual pages) wasn't done — no browser automation tool was available in this session; `npm run build` and `eslint` both pass clean on the new frontend files.

## Known gaps / follow-ups

- Only one seeded demo course exists (`dQw4w9WgXcQ`, chosen only because it's guaranteed to have captions). Needs real Passion to Serve course content and, eventually, an Operator-facing way to add courses.
- Speech-to-text input and AI notes are explicitly out of scope for this slice (per `SPEC.md`) — separate features.
- No persistence: chat history and progress are lost on refresh. Revisit once there's a reason to track what a beneficiary has already learned (ties into the course-dependency pain point in the root `CLAUDE.md`).
- Full browser/manual QA of the two new Vue pages hasn't been done — recommended before this ships to real users.
