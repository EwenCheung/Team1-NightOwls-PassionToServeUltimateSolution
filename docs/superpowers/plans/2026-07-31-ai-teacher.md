# AI Teacher (YouTube-based) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Given a system-curated list of courses (YouTube videos), let a beneficiary pick one and have an AI teacher explain it conversationally — proactively on pause/end, and on-demand via chat — in a chosen language.

**Architecture:** New Python (FastAPI) service (`ai_teacher_service/`) owns transcript extraction (`youtube-transcript-api`) and OpenAI chat calls. Express (`backend/`) adds a thin proxy under the existing `beneficiary` route tree — no logic, just forwarding. Vue (`frontend/`) adds a course-list page and a player+chat page, using the native YouTube IFrame Player API for playback events. Fully stateless server-side: transcript + conversation history round-trip with every request; nothing persisted to a database.

**Tech Stack:** FastAPI, pydantic, `openai` SDK, `youtube-transcript-api`, pytest (Python service). Express 5, native `fetch` (Node 22, no new dependency) (proxy). Vue 3 `<script setup>`, vitest (new dev dependency — first test runner in the frontend package) for the pure logic/API-client modules.

## Global Constraints

- No database changes — feature is stateless server-side (SPEC.md "Data model").
- AI-generated chat replies must be visibly labeled as AI-generated in the UI (root `CLAUDE.md` convention).
- Proxy paths are `/beneficiary/ai-teacher/{courses,transcript,chat}` — no `/api` prefix, matching how `index.js` mounts role routers (`app.use("/beneficiary", requireAuth("beneficiary"), beneficiaryRoute)`).
- Proactive pause trigger fires only after a 30s-since-last-proactive cooldown (SPEC.md).
- Every request/response shape must match `docs/feature/ai-teacher/SPEC.md` exactly — that's the contract between the three layers.
- New Python service needs its own `.env` (`OPENAI_API_KEY`, copied from `backend/.env`'s value) since it's a separate process — not shared with Express's `.env`.

---

## Task 1: Python service scaffold + `/courses` endpoint

**Files:**
- Create: `ai_teacher_service/__init__.py` (empty)
- Create: `ai_teacher_service/schemas.py`
- Create: `ai_teacher_service/courses.py`
- Create: `ai_teacher_service/main.py`
- Create: `ai_teacher_service/requirements.txt`
- Create: `ai_teacher_service/.env.example`
- Create: `ai_teacher_service/tests/__init__.py` (empty)
- Test: `ai_teacher_service/tests/test_courses.py`
- Test: `ai_teacher_service/tests/test_main.py`

**Interfaces:**
- Produces: `courses.get_courses() -> list[dict]` where each dict is `{"id": str, "title": str, "youtubeVideoId": str}`.
- Produces: `schemas.Course`, `schemas.CoursesResponse` (pydantic models matching the dict shape above).
- Produces: FastAPI `app` instance in `main.py` with `GET /courses` wired up.

- [ ] **Step 1: Write the failing test for `get_courses`**

```python
# ai_teacher_service/tests/test_courses.py
from ai_teacher_service.courses import get_courses


def test_get_courses_returns_nonempty_list_of_course_dicts():
    courses = get_courses()
    assert isinstance(courses, list)
    assert len(courses) >= 1
    for course in courses:
        assert set(course.keys()) == {"id", "title", "youtubeVideoId"}
        assert isinstance(course["id"], str) and course["id"]
        assert isinstance(course["title"], str) and course["title"]
        assert isinstance(course["youtubeVideoId"], str) and course["youtubeVideoId"]


def test_get_courses_ids_are_unique():
    courses = get_courses()
    ids = [c["id"] for c in courses]
    assert len(ids) == len(set(ids))
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd ai_teacher_service && python -m pytest tests/test_courses.py -v` (run from repo root as `python -m pytest ai_teacher_service/tests/test_courses.py -v`)
Expected: FAIL with `ModuleNotFoundError: No module named 'ai_teacher_service.courses'`

- [ ] **Step 3: Write minimal implementation**

```python
# ai_teacher_service/courses.py
"""Seed course catalog. Placeholder demo data — swap for real
Passion to Serve course content once an operator-facing catalog exists."""

_SEED_COURSES = [
    {
        "id": "demo-course-1",
        "title": "Demo Course: AI Teacher Walkthrough",
        "youtubeVideoId": "dQw4w9WgXcQ",
    },
]


def get_courses() -> list[dict]:
    return list(_SEED_COURSES)
```

```python
# ai_teacher_service/schemas.py
from typing import Literal, Optional
from pydantic import BaseModel


class Course(BaseModel):
    id: str
    title: str
    youtubeVideoId: str


class CoursesResponse(BaseModel):
    courses: list[Course]


class TranscriptRequest(BaseModel):
    youtubeVideoId: str


class TranscriptLine(BaseModel):
    start: float
    duration: float
    text: str


class TranscriptResponse(BaseModel):
    videoId: str
    transcript: list[TranscriptLine]


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    transcript: list[TranscriptLine]
    history: list[ChatMessage]
    trigger: Literal["question", "proactive_pause", "proactive_end"]
    message: Optional[str] = None
    windowStart: Optional[float] = None
    windowEnd: Optional[float] = None
    language: str


class ChatResponse(BaseModel):
    reply: str
```

```python
# ai_teacher_service/main.py
from fastapi import FastAPI

from ai_teacher_service.schemas import CoursesResponse
from ai_teacher_service.courses import get_courses

app = FastAPI()


@app.get("/courses", response_model=CoursesResponse)
def list_courses():
    return {"courses": get_courses()}
```

```
# ai_teacher_service/requirements.txt
fastapi
uvicorn[standard]
pydantic
openai
youtube-transcript-api
python-dotenv
pytest
httpx
```

```
# ai_teacher_service/.env.example
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

- [ ] **Step 4: Run test to verify it passes**

Run: `python -m pytest ai_teacher_service/tests/test_courses.py -v`
Expected: PASS (2 tests)

- [ ] **Step 5: Write the failing test for the `/courses` endpoint**

```python
# ai_teacher_service/tests/test_main.py
from fastapi.testclient import TestClient

from ai_teacher_service.main import app

client = TestClient(app)


def test_get_courses_endpoint_returns_seeded_courses():
    response = client.get("/courses")
    assert response.status_code == 200
    body = response.json()
    assert "courses" in body
    assert len(body["courses"]) >= 1
    assert set(body["courses"][0].keys()) == {"id", "title", "youtubeVideoId"}
```

- [ ] **Step 6: Run test to verify it fails, then passes**

Run: `python -m pytest ai_teacher_service/tests/test_main.py -v`
Expected: since `main.py` already has `/courses` wired from Step 3, this should PASS immediately — confirms the endpoint contract. If it fails, fix `main.py` until it passes.

- [ ] **Step 7: Commit**

```bash
git add ai_teacher_service/
git commit -m "feat(ai-teacher): scaffold Python service with GET /courses"
```

---

## Task 2: `/transcript` endpoint

**Files:**
- Create: `ai_teacher_service/transcript.py`
- Modify: `ai_teacher_service/main.py`
- Test: `ai_teacher_service/tests/test_transcript.py`
- Modify: `ai_teacher_service/tests/test_main.py`

**Interfaces:**
- Consumes: nothing from Task 1 directly (independent module), but `main.py` from Task 1 is extended.
- Produces: `transcript.fetch_transcript(video_id: str) -> list[dict]` where each dict is `{"start": float, "duration": float, "text": str}`.
- Produces: `transcript.NoCaptionsError`, `transcript.VideoNotFoundError` (exception classes, no fields).
- Produces: `POST /transcript` on the FastAPI `app`, per SPEC.md's exact request/response shape.

- [ ] **Step 1: Write the failing tests for `fetch_transcript`**

```python
# ai_teacher_service/tests/test_transcript.py
import pytest
from youtube_transcript_api._errors import TranscriptsDisabled, VideoUnavailable

from ai_teacher_service.transcript import (
    fetch_transcript,
    NoCaptionsError,
    VideoNotFoundError,
)


def test_fetch_transcript_returns_normalized_lines(monkeypatch):
    raw = [
        {"start": 0.0, "duration": 2.5, "text": "Hello there"},
        {"start": 2.5, "duration": 3.0, "text": "Welcome to the lesson"},
    ]
    monkeypatch.setattr(
        "ai_teacher_service.transcript.YouTubeTranscriptApi.get_transcript",
        lambda video_id: raw,
    )
    result = fetch_transcript("abc123")
    assert result == raw


def test_fetch_transcript_raises_no_captions_when_disabled(monkeypatch):
    def raise_disabled(video_id):
        raise TranscriptsDisabled(video_id)

    monkeypatch.setattr(
        "ai_teacher_service.transcript.YouTubeTranscriptApi.get_transcript",
        raise_disabled,
    )
    with pytest.raises(NoCaptionsError):
        fetch_transcript("abc123")


def test_fetch_transcript_raises_video_not_found_when_unavailable(monkeypatch):
    def raise_unavailable(video_id):
        raise VideoUnavailable(video_id)

    monkeypatch.setattr(
        "ai_teacher_service.transcript.YouTubeTranscriptApi.get_transcript",
        raise_unavailable,
    )
    with pytest.raises(VideoNotFoundError):
        fetch_transcript("abc123")
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python -m pytest ai_teacher_service/tests/test_transcript.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'ai_teacher_service.transcript'`

- [ ] **Step 3: Write minimal implementation**

```python
# ai_teacher_service/transcript.py
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import (
    NoTranscriptFound,
    TranscriptsDisabled,
    VideoUnavailable,
)


class NoCaptionsError(Exception):
    pass


class VideoNotFoundError(Exception):
    pass


def fetch_transcript(video_id: str) -> list[dict]:
    try:
        return YouTubeTranscriptApi.get_transcript(video_id)
    except VideoUnavailable as exc:
        raise VideoNotFoundError(video_id) from exc
    except (TranscriptsDisabled, NoTranscriptFound) as exc:
        raise NoCaptionsError(video_id) from exc
```

- [ ] **Step 4: Run test to verify it passes**

Run: `python -m pytest ai_teacher_service/tests/test_transcript.py -v`
Expected: PASS (3 tests)

- [ ] **Step 5: Write the failing tests for the `/transcript` endpoint**

Append to `ai_teacher_service/tests/test_main.py`:

```python
from ai_teacher_service import transcript as transcript_module


def test_post_transcript_returns_lines_on_success(monkeypatch):
    monkeypatch.setattr(
        transcript_module,
        "fetch_transcript",
        lambda video_id: [{"start": 0.0, "duration": 1.0, "text": "hi"}],
    )
    response = client.post("/transcript", json={"youtubeVideoId": "abc123"})
    assert response.status_code == 200
    body = response.json()
    assert body["videoId"] == "abc123"
    assert body["transcript"] == [{"start": 0.0, "duration": 1.0, "text": "hi"}]


def test_post_transcript_returns_422_when_no_captions(monkeypatch):
    def raise_no_captions(video_id):
        raise transcript_module.NoCaptionsError(video_id)

    monkeypatch.setattr(transcript_module, "fetch_transcript", raise_no_captions)
    response = client.post("/transcript", json={"youtubeVideoId": "abc123"})
    assert response.status_code == 422
    assert response.json()["detail"] == {"error": "no_captions"}


def test_post_transcript_returns_404_when_video_not_found(monkeypatch):
    def raise_not_found(video_id):
        raise transcript_module.VideoNotFoundError(video_id)

    monkeypatch.setattr(transcript_module, "fetch_transcript", raise_not_found)
    response = client.post("/transcript", json={"youtubeVideoId": "abc123"})
    assert response.status_code == 404
    assert response.json()["detail"] == {"error": "video_not_found"}
```

Note: `monkeypatch.setattr(transcript_module, "fetch_transcript", ...)` only works if `main.py` calls `transcript.fetch_transcript(...)` (module-qualified), not `from .transcript import fetch_transcript` — write `main.py` accordingly in Step 6.

- [ ] **Step 6: Update `main.py` to add the endpoint**

```python
# ai_teacher_service/main.py — add these imports and endpoint
from fastapi import FastAPI, HTTPException

from ai_teacher_service.schemas import (
    CoursesResponse,
    TranscriptRequest,
    TranscriptResponse,
)
from ai_teacher_service.courses import get_courses
from ai_teacher_service import transcript

app = FastAPI()


@app.get("/courses", response_model=CoursesResponse)
def list_courses():
    return {"courses": get_courses()}


@app.post("/transcript", response_model=TranscriptResponse)
def get_transcript_endpoint(body: TranscriptRequest):
    try:
        lines = transcript.fetch_transcript(body.youtubeVideoId)
    except transcript.VideoNotFoundError:
        raise HTTPException(status_code=404, detail={"error": "video_not_found"})
    except transcript.NoCaptionsError:
        raise HTTPException(status_code=422, detail={"error": "no_captions"})
    return {"videoId": body.youtubeVideoId, "transcript": lines}
```

- [ ] **Step 7: Run all Python tests to verify they pass**

Run: `python -m pytest ai_teacher_service/ -v`
Expected: PASS (all tests from Tasks 1 and 2)

- [ ] **Step 8: Commit**

```bash
git add ai_teacher_service/
git commit -m "feat(ai-teacher): add POST /transcript with captions/not-found handling"
```

---

## Task 3: `/chat` endpoint

**Files:**
- Create: `ai_teacher_service/chat.py`
- Modify: `ai_teacher_service/main.py`
- Test: `ai_teacher_service/tests/test_chat.py`
- Modify: `ai_teacher_service/tests/test_main.py`

**Interfaces:**
- Consumes: nothing from Tasks 1–2 directly (independent module); `main.py` is extended again.
- Produces: `chat.window_transcript(transcript: list[dict], start: float, end: float) -> list[dict]`.
- Produces: `chat.build_messages(transcript, history, trigger, message, window_start, window_end, language) -> list[dict]` (OpenAI-style `{"role", "content"}` messages).
- Produces: `chat.get_ai_reply(client, transcript, history, trigger, message, window_start, window_end, language) -> str`.
- Produces: `chat.get_openai_client() -> OpenAI` (FastAPI dependency, lazily constructs the client from `OPENAI_API_KEY`).
- Produces: `POST /chat` on the FastAPI `app`, per SPEC.md's exact request/response shape, using FastAPI `Depends(chat.get_openai_client)` so tests can override it.

- [ ] **Step 1: Write the failing tests for `window_transcript` and `build_messages`**

```python
# ai_teacher_service/tests/test_chat.py
from ai_teacher_service.chat import window_transcript, build_messages

TRANSCRIPT = [
    {"start": 0.0, "duration": 5.0, "text": "Intro line"},
    {"start": 10.0, "duration": 5.0, "text": "Middle line"},
    {"start": 20.0, "duration": 5.0, "text": "End line"},
]


def test_window_transcript_filters_by_start_time():
    result = window_transcript(TRANSCRIPT, start=5.0, end=25.0)
    assert result == TRANSCRIPT[1:]


def test_window_transcript_empty_when_no_lines_in_range():
    result = window_transcript(TRANSCRIPT, start=100.0, end=200.0)
    assert result == []


def test_build_messages_for_question_includes_full_transcript_and_message():
    history = [{"role": "user", "content": "earlier question"}]
    messages = build_messages(
        TRANSCRIPT, history, "question", "what is this about?", None, None, "en"
    )
    assert messages[0]["role"] == "system"
    assert "Intro line" in messages[0]["content"]
    assert "End line" in messages[0]["content"]
    assert messages[1] == {"role": "user", "content": "earlier question"}
    assert messages[-1] == {"role": "user", "content": "what is this about?"}


def test_build_messages_for_proactive_pause_windows_transcript():
    messages = build_messages(TRANSCRIPT, [], "proactive_pause", None, 0.0, 8.0, "en")
    assert "Intro line" in messages[0]["content"]
    assert "Middle line" not in messages[0]["content"]
    assert "End line" not in messages[0]["content"]


def test_build_messages_for_proactive_end_includes_full_transcript():
    messages = build_messages(TRANSCRIPT, [], "proactive_end", None, None, None, "en")
    assert "Intro line" in messages[0]["content"]
    assert "Middle line" in messages[0]["content"]
    assert "End line" in messages[0]["content"]


def test_build_messages_uses_requested_language_in_instruction():
    messages = build_messages(TRANSCRIPT, [], "proactive_end", None, None, None, "zh")
    assert "zh" in messages[0]["content"]
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python -m pytest ai_teacher_service/tests/test_chat.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'ai_teacher_service.chat'`

- [ ] **Step 3: Write minimal implementation**

```python
# ai_teacher_service/chat.py
import os

from openai import OpenAI

DEFAULT_MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")

_client: OpenAI | None = None


def get_openai_client() -> OpenAI:
    global _client
    if _client is None:
        _client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
    return _client


def window_transcript(transcript: list[dict], start: float, end: float) -> list[dict]:
    return [line for line in transcript if start <= line["start"] < end]


def _format_transcript(lines: list[dict]) -> str:
    return "\n".join(f"[{line['start']:.0f}s] {line['text']}" for line in lines)


def build_messages(
    transcript: list[dict],
    history: list[dict],
    trigger: str,
    message: str | None,
    window_start: float | None,
    window_end: float | None,
    language: str,
) -> list[dict]:
    if trigger == "proactive_pause":
        segment = window_transcript(transcript, window_start, window_end)
        instruction = (
            f"The student just watched this part of the video. Proactively "
            f"explain it conversationally in {language}, like a teacher, in "
            f"2-4 sentences."
        )
        context = _format_transcript(segment)
    elif trigger == "proactive_end":
        instruction = (
            f"The student just finished the whole video. Give a short recap "
            f"in {language}, in 3-5 sentences."
        )
        context = _format_transcript(transcript)
    elif trigger == "question":
        instruction = (
            f"Answer the student's question in {language}, using the "
            f"transcript as context. Be conversational and clear, like a "
            f"teacher."
        )
        context = _format_transcript(transcript)
    else:
        raise ValueError(f"unknown trigger: {trigger}")

    system_prompt = (
        "You are a friendly, patient AI teacher helping an adult learner "
        f"understand a video.\n\nVideo transcript:\n{context}\n\n{instruction}"
    )
    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history)
    if trigger == "question":
        messages.append({"role": "user", "content": message})
    return messages


def get_ai_reply(
    client: OpenAI,
    transcript: list[dict],
    history: list[dict],
    trigger: str,
    message: str | None,
    window_start: float | None,
    window_end: float | None,
    language: str,
) -> str:
    messages = build_messages(
        transcript, history, trigger, message, window_start, window_end, language
    )
    response = client.chat.completions.create(model=DEFAULT_MODEL, messages=messages)
    return response.choices[0].message.content
```

- [ ] **Step 4: Run test to verify it passes**

Run: `python -m pytest ai_teacher_service/tests/test_chat.py -v`
Expected: PASS (6 tests)

- [ ] **Step 5: Write the failing tests for the `/chat` endpoint**

Append to `ai_teacher_service/tests/test_main.py`:

```python
from ai_teacher_service import chat as chat_module
from ai_teacher_service.main import app as main_app


class FakeCompletions:
    def create(self, model, messages):
        class _Choice:
            class _Message:
                content = "This is a fake AI reply."
            message = _Message()
        class _Response:
            choices = [_Choice()]
        return _Response()


class FakeOpenAIClient:
    chat = type("Chat", (), {"completions": FakeCompletions()})()


def _override_openai_client():
    return FakeOpenAIClient()


def test_post_chat_returns_reply_for_question():
    main_app.dependency_overrides[chat_module.get_openai_client] = _override_openai_client
    response = client.post(
        "/chat",
        json={
            "transcript": [{"start": 0.0, "duration": 1.0, "text": "hi"}],
            "history": [],
            "trigger": "question",
            "message": "what is this video about?",
            "language": "en",
        },
    )
    main_app.dependency_overrides.clear()
    assert response.status_code == 200
    assert response.json() == {"reply": "This is a fake AI reply."}


def test_post_chat_returns_400_when_question_missing_message():
    response = client.post(
        "/chat",
        json={
            "transcript": [],
            "history": [],
            "trigger": "question",
            "language": "en",
        },
    )
    assert response.status_code == 400
    assert response.json()["detail"] == {"error": "invalid_request"}


def test_post_chat_returns_400_when_proactive_pause_missing_window():
    response = client.post(
        "/chat",
        json={
            "transcript": [],
            "history": [],
            "trigger": "proactive_pause",
            "language": "en",
        },
    )
    assert response.status_code == 400
    assert response.json()["detail"] == {"error": "invalid_request"}


def test_post_chat_returns_502_when_openai_call_fails():
    class BrokenCompletions:
        def create(self, model, messages):
            raise RuntimeError("upstream failure")

    class BrokenClient:
        chat = type("Chat", (), {"completions": BrokenCompletions()})()

    main_app.dependency_overrides[chat_module.get_openai_client] = lambda: BrokenClient()
    response = client.post(
        "/chat",
        json={
            "transcript": [],
            "history": [],
            "trigger": "proactive_end",
            "language": "en",
        },
    )
    main_app.dependency_overrides.clear()
    assert response.status_code == 502
    assert response.json()["detail"] == {"error": "ai_unavailable"}
```

- [ ] **Step 6: Update `main.py` to add the endpoint**

```python
# ai_teacher_service/main.py — add these imports and endpoint
from fastapi import Depends, FastAPI, HTTPException

from ai_teacher_service.schemas import (
    ChatRequest,
    ChatResponse,
    CoursesResponse,
    TranscriptRequest,
    TranscriptResponse,
)
from ai_teacher_service.courses import get_courses
from ai_teacher_service import chat, transcript

app = FastAPI()


@app.get("/courses", response_model=CoursesResponse)
def list_courses():
    return {"courses": get_courses()}


@app.post("/transcript", response_model=TranscriptResponse)
def get_transcript_endpoint(body: TranscriptRequest):
    try:
        lines = transcript.fetch_transcript(body.youtubeVideoId)
    except transcript.VideoNotFoundError:
        raise HTTPException(status_code=404, detail={"error": "video_not_found"})
    except transcript.NoCaptionsError:
        raise HTTPException(status_code=422, detail={"error": "no_captions"})
    return {"videoId": body.youtubeVideoId, "transcript": lines}


@app.post("/chat", response_model=ChatResponse)
def chat_endpoint(body: ChatRequest, client=Depends(chat.get_openai_client)):
    if body.trigger == "question" and not body.message:
        raise HTTPException(status_code=400, detail={"error": "invalid_request"})
    if body.trigger == "proactive_pause" and (
        body.windowStart is None or body.windowEnd is None
    ):
        raise HTTPException(status_code=400, detail={"error": "invalid_request"})

    try:
        reply = chat.get_ai_reply(
            client,
            transcript=[line.model_dump() for line in body.transcript],
            history=[h.model_dump() for h in body.history],
            trigger=body.trigger,
            message=body.message,
            window_start=body.windowStart,
            window_end=body.windowEnd,
            language=body.language,
        )
    except Exception:
        raise HTTPException(status_code=502, detail={"error": "ai_unavailable"})
    return {"reply": reply}
```

- [ ] **Step 7: Run all Python tests to verify they pass**

Run: `python -m pytest ai_teacher_service/ -v`
Expected: PASS (all tests from Tasks 1–3)

- [ ] **Step 8: Commit**

```bash
git add ai_teacher_service/
git commit -m "feat(ai-teacher): add POST /chat with proactive/question triggers"
```

---

## Task 4: Express proxy

**Files:**
- Create: `backend/controllers/beneficiary/ai-teacher.controller.js`
- Create: `backend/routes/beneficiary/ai-teacher.route.js`
- Modify: `backend/routes/beneficiary/beneficiary.route.js`
- Test: `backend/controllers/beneficiary/ai-teacher.controller.test.js`
- Modify: `backend/package.json` (add `"test": "node --test"` script)

**Interfaces:**
- Consumes: nothing from earlier tasks (talks to the Python service over HTTP, not in-process).
- Produces: Express router mounted at `/beneficiary/ai-teacher` exposing `GET /courses`, `POST /transcript`, `POST /chat`, forwarding to `${AI_TEACHER_SERVICE_URL}` (env var, default `http://localhost:8000`).

- [ ] **Step 1: Add the test script to `backend/package.json`**

In `backend/package.json`, add to `"scripts"`:

```json
"test": "node --test"
```

- [ ] **Step 2: Write the failing test**

```javascript
// backend/controllers/beneficiary/ai-teacher.controller.test.js
import { test, mock, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import * as aiTeacherController from "./ai-teacher.controller.js";

function makeRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

let originalFetch;

beforeEach(() => {
  originalFetch = global.fetch;
});

afterEach(() => {
  global.fetch = originalFetch;
});

test("getCourses forwards to the Python service and passes through the response", async () => {
  global.fetch = mock.fn(async (url, init) => {
    assert.equal(url, "http://localhost:8000/courses");
    assert.equal(init.method, "GET");
    return {
      status: 200,
      json: async () => ({ courses: [{ id: "c1", title: "Course 1", youtubeVideoId: "abc" }] }),
    };
  });

  const req = { method: "GET", body: {} };
  const res = makeRes();
  await aiTeacherController.getCourses(req, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { courses: [{ id: "c1", title: "Course 1", youtubeVideoId: "abc" }] });
});

test("postChat forwards the request body as JSON and passes through status + body", async () => {
  global.fetch = mock.fn(async (url, init) => {
    assert.equal(url, "http://localhost:8000/chat");
    assert.equal(init.method, "POST");
    assert.equal(init.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(init.body), { trigger: "question", message: "hi", transcript: [], history: [], language: "en" });
    return { status: 200, json: async () => ({ reply: "hello!" }) };
  });

  const req = { method: "POST", body: { trigger: "question", message: "hi", transcript: [], history: [], language: "en" } };
  const res = makeRes();
  await aiTeacherController.postChat(req, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { reply: "hello!" });
});

test("postChat passes through a non-2xx status and error body from the Python service", async () => {
  global.fetch = mock.fn(async () => ({
    status: 502,
    json: async () => ({ error: "ai_unavailable" }),
  }));

  const req = { method: "POST", body: {} };
  const res = makeRes();
  await aiTeacherController.postChat(req, res);

  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.body, { error: "ai_unavailable" });
});

test("getTranscript returns 502 ai_unavailable when the Python service is unreachable", async () => {
  global.fetch = mock.fn(async () => {
    throw new Error("connection refused");
  });

  const req = { method: "POST", body: { youtubeVideoId: "abc" } };
  const res = makeRes();
  await aiTeacherController.getTranscript(req, res);

  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.body, { error: "ai_unavailable" });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd backend && npm test`
Expected: FAIL — `Cannot find module './ai-teacher.controller.js'`

- [ ] **Step 4: Write minimal implementation**

```javascript
// backend/controllers/beneficiary/ai-teacher.controller.js
const AI_TEACHER_SERVICE_URL = process.env.AI_TEACHER_SERVICE_URL || "http://localhost:8000";

async function forward(path, req, res) {
  const url = `${AI_TEACHER_SERVICE_URL}${path}`;
  const init =
    req.method === "GET"
      ? { method: "GET" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(req.body),
        };

  let response;
  try {
    response = await fetch(url, init);
  } catch {
    res.status(502).json({ error: "ai_unavailable" });
    return;
  }
  const data = await response.json();
  res.status(response.status).json(data);
}

export const getCourses = (req, res) => forward("/courses", req, res);
export const getTranscript = (req, res) => forward("/transcript", req, res);
export const postChat = (req, res) => forward("/chat", req, res);
```

```javascript
// backend/routes/beneficiary/ai-teacher.route.js
import { Router } from "express";
import * as aiTeacherController from "../../controllers/beneficiary/ai-teacher.controller.js";

export const router = Router();

router.get("/courses", aiTeacherController.getCourses);
router.post("/transcript", aiTeacherController.getTranscript);
router.post("/chat", aiTeacherController.postChat);
```

```javascript
// backend/routes/beneficiary/beneficiary.route.js — add these two lines
import { router as aiTeacherRoute } from "./ai-teacher.route.js";
// ...
router.use("/ai-teacher", aiTeacherRoute)
```

- [ ] **Step 5: Run test to verify it passes**

Run: `cd backend && npm test`
Expected: PASS (4 tests)

- [ ] **Step 6: Commit**

```bash
git add backend/
git commit -m "feat(ai-teacher): add Express proxy routes under /beneficiary/ai-teacher"
```

---

## Task 5: Frontend logic module (cooldown + payload building)

**Files:**
- Create: `frontend/src/pages/Beneficiary/aiTeacher/logic.js`
- Test: `frontend/src/pages/Beneficiary/aiTeacher/logic.test.js`
- Modify: `frontend/package.json` (add `vitest` dev dependency + `"test": "vitest run"` script)
- Create: `frontend/vitest.config.js`

**Interfaces:**
- Produces: `PROACTIVE_COOLDOWN_SECONDS` (number, `30`).
- Produces: `canTriggerProactivePause(secondsSinceLastProactive: number | null) -> boolean`.
- Produces: `buildChatPayload({ transcript, history, trigger, message, windowStart, windowEnd, language }) -> object` — validates required fields per trigger (throws `Error` if invalid) and returns the exact request body shape from SPEC.md.

- [ ] **Step 1: Install vitest and add the config**

```bash
cd frontend && npm install -D vitest
```

```javascript
// frontend/vitest.config.js
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
  },
})
```

Add to `frontend/package.json` `"scripts"`:

```json
"test": "vitest run"
```

- [ ] **Step 2: Write the failing tests**

```javascript
// frontend/src/pages/Beneficiary/aiTeacher/logic.test.js
import { describe, it, expect } from 'vitest'
import { PROACTIVE_COOLDOWN_SECONDS, canTriggerProactivePause, buildChatPayload } from './logic.js'

describe('canTriggerProactivePause', () => {
  it('returns true when there is no prior proactive message', () => {
    expect(canTriggerProactivePause(null)).toBe(true)
  })

  it('returns false when under the cooldown', () => {
    expect(canTriggerProactivePause(10)).toBe(false)
  })

  it('returns true when at or past the cooldown', () => {
    expect(canTriggerProactivePause(PROACTIVE_COOLDOWN_SECONDS)).toBe(true)
    expect(canTriggerProactivePause(PROACTIVE_COOLDOWN_SECONDS + 5)).toBe(true)
  })
})

describe('buildChatPayload', () => {
  const transcript = [{ start: 0, duration: 1, text: 'hi' }]
  const history = [{ role: 'user', content: 'earlier' }]

  it('builds a question payload including the message', () => {
    const payload = buildChatPayload({
      transcript,
      history,
      trigger: 'question',
      message: 'what is this?',
      language: 'en',
    })
    expect(payload).toEqual({
      transcript,
      history,
      trigger: 'question',
      message: 'what is this?',
      language: 'en',
    })
  })

  it('throws when trigger is question but message is missing', () => {
    expect(() =>
      buildChatPayload({ transcript, history, trigger: 'question', language: 'en' })
    ).toThrow()
  })

  it('builds a proactive_pause payload including the window', () => {
    const payload = buildChatPayload({
      transcript,
      history,
      trigger: 'proactive_pause',
      windowStart: 0,
      windowEnd: 30,
      language: 'en',
    })
    expect(payload).toEqual({
      transcript,
      history,
      trigger: 'proactive_pause',
      windowStart: 0,
      windowEnd: 30,
      language: 'en',
    })
  })

  it('throws when trigger is proactive_pause but window is missing', () => {
    expect(() =>
      buildChatPayload({ transcript, history, trigger: 'proactive_pause', language: 'en' })
    ).toThrow()
  })

  it('builds a proactive_end payload with no message or window', () => {
    const payload = buildChatPayload({
      transcript,
      history,
      trigger: 'proactive_end',
      language: 'en',
    })
    expect(payload).toEqual({
      transcript,
      history,
      trigger: 'proactive_end',
      language: 'en',
    })
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd frontend && npx vitest run src/pages/Beneficiary/aiTeacher/logic.test.js`
Expected: FAIL — cannot find `./logic.js`

- [ ] **Step 4: Write minimal implementation**

```javascript
// frontend/src/pages/Beneficiary/aiTeacher/logic.js
export const PROACTIVE_COOLDOWN_SECONDS = 30

export function canTriggerProactivePause(secondsSinceLastProactive) {
  return secondsSinceLastProactive === null || secondsSinceLastProactive >= PROACTIVE_COOLDOWN_SECONDS
}

export function buildChatPayload({ transcript, history, trigger, message, windowStart, windowEnd, language }) {
  const base = { transcript, history, trigger, language }

  if (trigger === 'question') {
    if (!message) throw new Error('message is required for trigger "question"')
    return { ...base, message }
  }

  if (trigger === 'proactive_pause') {
    if (windowStart == null || windowEnd == null) {
      throw new Error('windowStart and windowEnd are required for trigger "proactive_pause"')
    }
    return { ...base, windowStart, windowEnd }
  }

  if (trigger === 'proactive_end') {
    return base
  }

  throw new Error(`unknown trigger: ${trigger}`)
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `cd frontend && npx vitest run src/pages/Beneficiary/aiTeacher/logic.test.js`
Expected: PASS (8 tests)

- [ ] **Step 6: Commit**

```bash
git add frontend/
git commit -m "feat(ai-teacher): add proactive-cooldown and chat-payload logic with vitest"
```

---

## Task 6: Frontend API client module

**Files:**
- Create: `frontend/src/pages/Beneficiary/aiTeacher/client.js`
- Test: `frontend/src/pages/Beneficiary/aiTeacher/client.test.js`

**Interfaces:**
- Consumes: nothing from Task 5 directly (independent of `logic.js`).
- Produces: `aiTeacherClient.getCourses() -> Promise<{status, data}>`.
- Produces: `aiTeacherClient.getTranscript(youtubeVideoId) -> Promise<{status, data}>`.
- Produces: `aiTeacherClient.postChat(payload) -> Promise<{status, data}>`.

- [ ] **Step 1: Write the failing tests**

```javascript
// frontend/src/pages/Beneficiary/aiTeacher/client.test.js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { aiTeacherClient } from './client.js'

let originalFetch

beforeEach(() => {
  originalFetch = global.fetch
})

afterEach(() => {
  global.fetch = originalFetch
})

describe('aiTeacherClient', () => {
  it('getCourses issues a GET and returns status + parsed body', async () => {
    global.fetch = vi.fn(async (url, init) => {
      expect(url).toContain('/beneficiary/ai-teacher/courses')
      expect(init.method).toBe('GET')
      return { status: 200, json: async () => ({ courses: [] }) }
    })
    const result = await aiTeacherClient.getCourses()
    expect(result).toEqual({ status: 200, data: { courses: [] } })
  })

  it('getTranscript posts the video id as JSON', async () => {
    global.fetch = vi.fn(async (url, init) => {
      expect(url).toContain('/beneficiary/ai-teacher/transcript')
      expect(init.method).toBe('POST')
      expect(JSON.parse(init.body)).toEqual({ youtubeVideoId: 'abc' })
      return { status: 422, json: async () => ({ error: 'no_captions' }) }
    })
    const result = await aiTeacherClient.getTranscript('abc')
    expect(result).toEqual({ status: 422, data: { error: 'no_captions' } })
  })

  it('postChat posts the payload as JSON', async () => {
    const payload = { trigger: 'question', message: 'hi', transcript: [], history: [], language: 'en' }
    global.fetch = vi.fn(async (url, init) => {
      expect(url).toContain('/beneficiary/ai-teacher/chat')
      expect(init.method).toBe('POST')
      expect(JSON.parse(init.body)).toEqual(payload)
      return { status: 200, json: async () => ({ reply: 'hello' }) }
    })
    const result = await aiTeacherClient.postChat(payload)
    expect(result).toEqual({ status: 200, data: { reply: 'hello' } })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run src/pages/Beneficiary/aiTeacher/client.test.js`
Expected: FAIL — cannot find `./client.js`

- [ ] **Step 3: Write minimal implementation**

```javascript
// frontend/src/pages/Beneficiary/aiTeacher/client.js
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  return { status: res.status, data }
}

export const aiTeacherClient = {
  getCourses: () => request('/beneficiary/ai-teacher/courses'),
  getTranscript: (youtubeVideoId) =>
    request('/beneficiary/ai-teacher/transcript', { method: 'POST', body: { youtubeVideoId } }),
  postChat: (payload) => request('/beneficiary/ai-teacher/chat', { method: 'POST', body: payload }),
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx vitest run src/pages/Beneficiary/aiTeacher/client.test.js`
Expected: PASS (3 tests)

- [ ] **Step 5: Run the full frontend test suite**

Run: `cd frontend && npm test`
Expected: PASS (all tests from Tasks 5–6, 11 total)

- [ ] **Step 6: Commit**

```bash
git add frontend/
git commit -m "feat(ai-teacher): add frontend API client for courses/transcript/chat"
```

---

## Task 7: Vue pages (course list + player/chat)

**Files:**
- Create: `frontend/src/pages/Beneficiary/AiTeacherCourseList.vue`
- Create: `frontend/src/pages/Beneficiary/AiTeacher.vue`
- Modify: `frontend/src/router/index.js`

**Interfaces:**
- Consumes: `aiTeacherClient` from Task 6 (`./aiTeacher/client.js`), `PROACTIVE_COOLDOWN_SECONDS`, `canTriggerProactivePause`, `buildChatPayload` from Task 5 (`./aiTeacher/logic.js`).
- Produces: two routed pages, no exports consumed elsewhere.

This task is UI wiring on top of already-tested logic/client modules — no new pure-logic branches are introduced, so no new unit tests are added here (per the plan's own conventions: trivial wiring doesn't need a dedicated test). Verify manually per Step 4.

- [ ] **Step 1: Add routes**

```javascript
// frontend/src/router/index.js — add these imports near the other Beneficiary imports
import AiTeacherCourseList from '@/pages/Beneficiary/AiTeacherCourseList.vue'
import AiTeacher from '@/pages/Beneficiary/AiTeacher.vue'
```

Add route entries alongside the other `Beneficiary`-role routes (match the existing route object shape — role/meta fields as used by neighboring Beneficiary routes in this file):

```javascript
{
  path: '/beneficiary/ai-teacher',
  name: 'BeneficiaryAiTeacherCourseList',
  component: AiTeacherCourseList,
  meta: { role: 'beneficiary' },
},
{
  path: '/beneficiary/ai-teacher/:courseId',
  name: 'BeneficiaryAiTeacher',
  component: AiTeacher,
  meta: { role: 'beneficiary' },
},
```

(Match `meta` to whatever the existing Beneficiary routes use for the router guard — copy the exact shape from a neighboring route entry rather than inventing a new one.)

- [ ] **Step 2: Build the course list page**

```vue
<!-- frontend/src/pages/Beneficiary/AiTeacherCourseList.vue -->
<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { aiTeacherClient } from './aiTeacher/client.js'

const router = useRouter()
const courses = ref([])
const loading = ref(true)
const errored = ref(false)

onMounted(async () => {
  const { status, data } = await aiTeacherClient.getCourses()
  loading.value = false
  if (status !== 200) {
    errored.value = true
    return
  }
  courses.value = data.courses
})

function openCourse(courseId) {
  router.push({ name: 'BeneficiaryAiTeacher', params: { courseId } })
}
</script>

<template>
  <div class="ai-teacher-course-list">
    <h1>AI Teacher</h1>
    <p v-if="loading">Loading courses…</p>
    <p v-else-if="errored">Couldn't load courses right now. Please try again later.</p>
    <ul v-else>
      <li v-for="course in courses" :key="course.id">
        <button type="button" @click="openCourse(course.id)">{{ course.title }}</button>
      </li>
    </ul>
  </div>
</template>
```

- [ ] **Step 3: Build the player/chat page**

```vue
<!-- frontend/src/pages/Beneficiary/AiTeacher.vue -->
<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { useRoute } from 'vue-router'
import { aiTeacherClient } from './aiTeacher/client.js'
import { canTriggerProactivePause, buildChatPayload } from './aiTeacher/logic.js'

const route = useRoute()
const courseId = route.params.courseId

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' },
  { code: 'ms', label: 'Bahasa Melayu' },
  { code: 'ta', label: 'தமிழ்' },
]

const status = ref('loading') // loading | no_captions | not_found | ready | fatal_error
const course = ref(null)
const transcript = ref([])
const messages = ref([]) // { role: 'user' | 'assistant', content, proactive: boolean }
const language = ref('en')
const chatInput = ref('')
const chatPending = ref(false)
const chatError = ref(false)

let player = null
let lastCoveredTime = 0
let lastProactiveAt = null // seconds of video playback at last proactive message

function history() {
  return messages.value.map((m) => ({ role: m.role, content: m.content }))
}

async function sendChat(trigger, extra = {}) {
  chatPending.value = true
  chatError.value = false
  try {
    const payload = buildChatPayload({
      transcript: transcript.value,
      history: history(),
      trigger,
      language: language.value,
      ...extra,
    })
    const { status: httpStatus, data } = await aiTeacherClient.postChat(payload)
    if (httpStatus !== 200) {
      chatError.value = true
      return
    }
    messages.value.push({ role: 'assistant', content: data.reply, proactive: trigger !== 'question' })
  } finally {
    chatPending.value = false
  }
}

async function askQuestion() {
  const message = chatInput.value.trim()
  if (!message) return
  messages.value.push({ role: 'user', content: message, proactive: false })
  chatInput.value = ''
  await sendChat('question', { message })
}

function onPlayerStateChange(event) {
  if (!window.YT) return
  const currentTime = player.getCurrentTime()

  if (event.data === window.YT.PlayerState.PAUSED) {
    const secondsSinceLastProactive = lastProactiveAt === null ? null : currentTime - lastProactiveAt
    if (canTriggerProactivePause(secondsSinceLastProactive) && currentTime > lastCoveredTime) {
      const windowStart = lastCoveredTime
      const windowEnd = currentTime
      lastCoveredTime = currentTime
      lastProactiveAt = currentTime
      sendChat('proactive_pause', { windowStart, windowEnd })
    }
  }

  if (event.data === window.YT.PlayerState.ENDED) {
    sendChat('proactive_end', {})
  }
}

function loadYouTubeIframeApi() {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve()
      return
    }
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(tag)
    window.onYouTubeIframeAPIReady = resolve
  })
}

async function initPlayer(videoId) {
  await loadYouTubeIframeApi()
  player = new window.YT.Player('ai-teacher-player', {
    videoId,
    events: {
      onStateChange: onPlayerStateChange,
    },
  })
}

onMounted(async () => {
  const coursesResult = await aiTeacherClient.getCourses()
  const found = coursesResult.data?.courses?.find((c) => c.id === courseId)
  if (!found) {
    status.value = 'not_found'
    return
  }
  course.value = found

  const { status: httpStatus, data } = await aiTeacherClient.getTranscript(found.youtubeVideoId)
  if (httpStatus === 422) {
    status.value = 'no_captions'
    return
  }
  if (httpStatus !== 200) {
    status.value = 'fatal_error'
    return
  }
  transcript.value = data.transcript
  status.value = 'ready'
  await initPlayer(found.youtubeVideoId)
})

onBeforeUnmount(() => {
  if (player && player.destroy) player.destroy()
})
</script>

<template>
  <div class="ai-teacher-page">
    <p v-if="status === 'loading'">Loading…</p>
    <p v-else-if="status === 'not_found'">Course not found. <router-link :to="{ name: 'BeneficiaryAiTeacherCourseList' }">Back to courses</router-link></p>
    <p v-else-if="status === 'no_captions'">This video doesn't have captions, so the AI teacher can't teach from it yet.</p>
    <p v-else-if="status === 'fatal_error'">Something went wrong loading this course. Please try again later.</p>

    <div v-else class="ai-teacher-ready">
      <h1>{{ course.title }}</h1>
      <div id="ai-teacher-player"></div>

      <label>
        Language:
        <select v-model="language">
          <option v-for="lang in LANGUAGES" :key="lang.code" :value="lang.code">{{ lang.label }}</option>
        </select>
      </label>

      <div class="chat-panel">
        <ul class="chat-messages">
          <li v-for="(m, i) in messages" :key="i" :class="m.role">
            <span v-if="m.role === 'assistant'" class="ai-badge">AI Teacher</span>
            {{ m.content }}
          </li>
        </ul>
        <p v-if="chatError">Something went wrong. <button type="button" @click="sendChat('question', { message: chatInput })">Retry</button></p>
        <form @submit.prevent="askQuestion">
          <input v-model="chatInput" :disabled="chatPending" placeholder="Ask the AI teacher a question…" />
          <button type="submit" :disabled="chatPending">Send</button>
        </form>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 4: Manual verification**

Run: `cd ai_teacher_service && uvicorn ai_teacher_service.main:app --reload --port 8000` (separate terminal), `cd backend && npm start`, `cd frontend && npm run dev`. Open `http://localhost:5173/beneficiary/ai-teacher`, confirm the seeded demo course lists, click into it, confirm the video loads and pausing/asking a question produces an AI Teacher-labeled reply in the chat panel. Since `AUTH_DISABLED=true` is set in `backend/.env`, no login is needed for this check.

- [ ] **Step 5: Commit**

```bash
git add frontend/
git commit -m "feat(ai-teacher): add course list and player/chat Vue pages"
```

---

## Task 8: Write IMPLEMENTED.md

**Files:**
- Create: `docs/feature/ai-teacher/IMPLEMENTED.md`

- [ ] **Step 1: Fill in the template**

Follow `docs/feature/sample_feature/IMPLEMENTED.md`'s structure: Summary, How it works (with a mermaid sequence diagram showing Beneficiary → Vue → Express → Python → OpenAI/YouTube), What changed (grouped by area), Known gaps / follow-ups (speech-to-text, AI notes, persistence, real course catalog beyond the one seeded demo entry).

- [ ] **Step 2: Commit**

```bash
git add docs/feature/ai-teacher/IMPLEMENTED.md
git commit -m "docs(ai-teacher): add IMPLEMENTED.md"
```
