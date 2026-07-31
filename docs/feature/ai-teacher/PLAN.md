# AI Teacher (YouTube-based) — Plan

## Idea

Beneficiaries take courses that start from YouTube video content. Today that's just "watch a video" — no teaching happens. This feature adds an AI teacher that sits alongside the video: it explains the content conversationally (proactively, and on request), answers questions in the beneficiary's chosen language, and treats the video as source material rather than the whole lesson.

This is the Beneficiary AI-teacher selling point from the root `CLAUDE.md`: the platform actively teaches (mechanism), not just hosts a course library (content dump). It's also the first working slice of "AI teacher, AI notes, and speech-to-text" — this slice is the AI teacher core only; speech-to-text input and AI notes (Ada's ownership) are explicit follow-ups, not built here.

## Plan

One phase — this is scoped to be small enough not to need splitting.

- Stand up a new Python (FastAPI) service, `ai_teacher_service/`, with three endpoints:
  - `GET /courses` — returns the system's seeded list of courses (id, title, YouTube video id). Beneficiaries pick from this list; they don't supply their own YouTube links.
  - `POST /transcript` — given a course's YouTube video id, pulls the caption transcript (`youtube-transcript-api`).
  - `POST /chat` — given a transcript slice, conversation history, a trigger type (`question` / `proactive_pause` / `proactive_end`), and a language, calls OpenAI and returns a reply.
- Add a thin Express proxy under `backend/routes/beneficiary/ai-teacher.route.js` that forwards to the Python service — no business logic in Express, just routing.
- Add two new Vue pages: `AiTeacherCourseList.vue` (browse the seeded courses) and `AiTeacher.vue` (video + chat for one course), embedding the video via the native YouTube IFrame Player API. Proactive prompts fire off native player pause/end events with a 30s cooldown so scrubbing doesn't spam the chat.
- No database changes — chat state is stateless server-side (transcript + history round-trip with every request) and lives only in the Vue component client-side (lost on refresh, by design for this slice).
- Build test-first: pytest for the Python service (transcript parsing, prompt construction, trigger windowing, mocked OpenAI calls), Node's built-in test runner for the Express proxy (forwarding behavior, error passthrough).

## Open questions

- None blocking — OpenAI key is already in `backend/.env`; the new Python service will need its own `.env` (same key, copied over) since it's a separate process.
