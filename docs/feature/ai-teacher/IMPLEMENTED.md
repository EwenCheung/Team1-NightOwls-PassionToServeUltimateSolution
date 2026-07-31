# AI Teacher (YouTube-based) — Implemented

## Summary

The AI teacher chat is now integrated directly into Ada's beneficiary course pages (`/courses/:id`), not a standalone experience. A beneficiary watching a course video sees a collapsible "AI Teacher" panel beside it (below it on mobile) that explains the content conversationally — proactively when the video is paused or ends, and on-demand when the beneficiary types a question — in whichever language the app is currently set to (the same global language switcher that already drives Ada's AI notes). This sits alongside, not instead of, the existing AI Notes and Quiz panels — three different ways to engage with the same course, on one page.

This closes the original slice's biggest gap: it used to run against a single placeholder demo video with its own separate pages. It now runs against the real 3-track, 9-course catalog, with real course content, real progression/unlock state, and one page per course instead of two parallel course experiences.

## How it works

```mermaid
sequenceDiagram
    participant B as Beneficiary (browser)
    participant V as Vue (CourseDetail.vue + AiTeacherChat.vue)
    participant N as Express/Node (courses + ai-teacher routes)
    participant P as Python service (FastAPI, chat only)
    participant Y as YouTube (captions + IFrame API)
    participant O as OpenAI

    B->>V: Open /courses/:id
    V->>N: GET /beneficiary/courses/:id
    N-->>V: course (title, youtube_video_id, status)
    V->>Y: load YouTube IFrame player (shared with resume-position tracking)
    V->>N: GET /beneficiary/courses/:id/transcript
    N->>Y: fetch captions (youtube-transcript package)
    Y-->>N: timestamped caption lines
    N-->>V: transcript

    B->>V: pause / end / ask a question
    V->>V: canTriggerProactivePause() / buildChatPayload() (useAiTeacherChat composable)
    V->>N: POST /beneficiary/ai-teacher/chat
    N->>P: POST /chat { transcript slice, history, trigger, language }
    P->>O: chat completion (system prompt built from transcript)
    O-->>P: reply
    P-->>N: { reply }
    N-->>V: { reply }
    V-->>B: reply shown in chat, labeled "AI Teacher"
```

Still stateless server-side: the Vue composable holds the transcript and conversation history in memory and sends the relevant slice with every `/chat` call. Nothing is written to a database — refreshing the page loses the conversation, unchanged from the original design.

## What changed in this integration pass

**Deleted** — the standalone experience this replaced:
- `pages/Beneficiary/AiTeacherCourseList.vue`, `AiTeacher.vue`, and the `/aiteacher`, `/aiteacher/:courseId` routes
- `ai_teacher_service/courses.py` (placeholder catalog) and its `GET /courses` endpoint — Ada's real catalog replaces it
- `ai_teacher_service/transcript.py` and its `POST /transcript` endpoint, plus the `youtube-transcript-api` dependency — see transcript consolidation below

**New — transcript now comes from Node, shared with AI notes:**
- `backend/helpers/youtubeTranscript.js` gained `getTranscriptSegments()` (timestamped `{start, duration, text}`), with the existing `getTranscriptText()` (used by AI notes generation) now built on top of it — one fetch, two shapes, instead of two separate implementations in two languages
- `GET /beneficiary/courses/:id/transcript` (new: `courses.model.js`/`courses.controller.js`/`courses.route.js`) exposes the timestamped version to the frontend; 422 on no captions, same "expected state, not a crash" handling as before
- The Python `/chat` endpoint never fetched a transcript itself — per the original SPEC it only ever *received* one — so nothing in `chat.py` changed

**Frontend restructuring:**
- `composables/aiTeacherChat/logic.js` + `client.js` (relocated from `pages/Beneficiary/aiTeacher/`, unchanged logic, `client.js`'s `getTranscript` now hits the Node endpoint above and `getCourses` was dropped)
- `composables/useAiTeacherChat.js` (new) — stateful composable wrapping the above: transcript loading, message history, proactive-trigger cooldown logic, collapse/expand (auto-expands on a proactive message so it's never silently missed). Returned via `reactive()` so a parent can pass the whole thing down as one prop and have nested refs still auto-unwrap in the child's template.
- `components/Course/AiTeacherChat.vue` (new) — purely presentational chat panel; all state/logic lives in the composable
- `pages/Beneficiary/CourseDetail.vue` — added a responsive grid (`grid-cols-1 md:grid-cols-[2fr_1fr]`, chat beside the video on desktop, below it on mobile); the *existing* YouTube player's `onStateChange` handler (previously only saving resume position) now also drives `aiTeacher.onPlayerPaused()` / `onPlayerEnded()` — one player instance, not two; the route-param watcher that already resets notes/quiz state on course navigation now also calls `aiTeacher.reset()` + `loadTranscript()`
- `i18n/messages.js` — added an `aiTeacher` key block (title, placeholders, error/no-captions copy) to all 6 locales, machine-translated to the same quality bar as the rest of the file
- Chat language is no longer its own picker — it reads the same `useI18n().locale` the AI notes panel already syncs to

## Running it locally

Same three processes as before:
1. `ai_teacher_service/`: `source .venv/bin/activate && uvicorn ai_teacher_service.main:app --reload --port 8000` from the repo root (needs `OPENAI_API_KEY` in `ai_teacher_service/.env`)
2. `backend/`: `npm start`
3. `frontend/`: `npm run dev`, then open `/courses/:id` for any real course (no more separate `/aiteacher` route)

Verified end-to-end via Playwright against real data: transcript fetch, on-demand Q&A (reply correctly grounded in the actual video content), the proactive-pause trigger (fired automatically on pause, no user input, correctly labeled "AI Teacher (proactive)"), and the responsive layout at both desktop and mobile widths.

## Known gaps / follow-ups

- Speech-to-text input is still out of scope (deferred, not dropped — typed chat only for now)
- Still no persistence: chat history is lost on refresh, same trade-off as the original slice
- Translations for the new `aiTeacher` message keys are machine-generated, unreviewed by native speakers — same caveat as the rest of `i18n/messages.js`
