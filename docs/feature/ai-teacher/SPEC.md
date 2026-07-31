# AI Teacher (YouTube-based) — Spec

## Scope

**In:**
- A small system-curated list of courses (seed data — id, title, YouTube video ID), shown to the beneficiary as a list to pick from. The beneficiary does **not** paste/choose an arbitrary YouTube URL — videos are pre-loaded by the system, matching how Operators/other roles will eventually curate course content.
- Given a selected course's YouTube video, extract its caption transcript.
- A chat interface where the beneficiary can ask questions about the video, answered using the transcript as grounding context.
- Proactive AI explanations: triggered when the video is paused (after a 30s-since-last-proactive-message cooldown) covering the segment just watched, and once when the video ends (a recap of the whole transcript).
- A language picker; the AI's replies (proactive and on-demand) come back in the selected language. The video itself is not translated/dubbed.
- Graceful handling when a video has no captions available.

**Out (explicitly, for this slice):**
- Speech-to-text input for the student (typed chat only for now).
- AI-generated notes (Ada's ownership, separate feature).
- Persisting chat history or progress across page reloads/sessions — everything is in-memory in the Vue component for this slice.
- Operator-facing course/video upload UI — the seed list is hardcoded data for this slice, not an authoring tool. Real course management is future work (Operator/Bryan territory).
- Course/learning-route sequencing, prerequisites, goal-setting (Michelle's ownership — this feature is just the "teach one video" unit those flows would eventually call into).
- Non-YouTube video sources.
- Chapter-aware segmentation beyond simple timestamp windowing (no manual chapter markers, no video analysis).

## Data model

No new tables. No Supabase schema changes. This feature is stateless server-side by design — all state (transcript, conversation history, language) is held client-side in the Vue component for the duration of the page session.

## API / interface

### Python service (`ai_teacher_service/`, FastAPI)

```
GET /courses
  Response: 200 { "courses": [{ "id": string, "title": string, "youtubeVideoId": string }] }

POST /transcript
  Request:  { "youtubeVideoId": string }
  Response: 200 { "videoId": string, "transcript": [{ "start": number, "duration": number, "text": string }] }
            422 { "error": "no_captions" }
            404 { "error": "video_not_found" }

POST /chat
  Request:
    {
      "transcript": [{ "start": number, "duration": number, "text": string }],
      "history": [{ "role": "user" | "assistant", "content": string }],
      "trigger": "question" | "proactive_pause" | "proactive_end",
      "message": string,       // required when trigger === "question"
      "windowStart": number,   // seconds; required when trigger === "proactive_pause"
      "windowEnd": number,     // seconds; required when trigger === "proactive_pause"
      "language": string       // "en" | "zh" | "ms" | "ta"
    }
  Response: 200 { "reply": string }
            502 { "error": "ai_unavailable" }
            400 { "error": "invalid_request" }   // e.g. missing message for "question" trigger
```

Prompt construction rule: for `question`, the model gets the full transcript (truncated to a token budget for very long videos) + conversation history + the question. For `proactive_pause`, the model gets only the transcript lines between `windowStart` and `windowEnd`. For `proactive_end`, the model gets the full transcript and is asked for a short recap.

### Express proxy (`backend/routes/beneficiary/ai-teacher.route.js`)

```
GET  /api/beneficiary/ai-teacher/courses     → forwards to Python /courses, passes response through unchanged
POST /api/beneficiary/ai-teacher/transcript  → forwards to Python /transcript, passes response through unchanged
POST /api/beneficiary/ai-teacher/chat        → forwards to Python /chat, passes response through unchanged
```

No auth/session logic beyond whatever the existing beneficiary route tree already applies — this feature doesn't introduce new access-control rules.

## UI

Two new pages/views under `frontend/src/pages/Beneficiary/`:

1. **`AiTeacherCourseList.vue`** — lists the seeded courses (title + thumbnail) fetched from `GET /courses`. Clicking a course navigates to the player view with its id (route param, e.g. `/beneficiary/ai-teacher/:courseId`).
2. **`AiTeacher.vue`** — the player + chat view for one course.

States (player view):
- **Loading** — resolving the course id, transcript fetch in flight. Skeleton/spinner, no chat input yet.
- **No captions** — explicit message: "This video doesn't have captions, so the AI teacher can't teach from it yet." No chat panel shown. This is a real, expected outcome, not an error page.
- **Ready** — YouTube IFrame player + chat panel + language picker. Proactive messages appear inline, visually tagged (e.g. a small "AI" badge distinct from user-asked replies) per the CLAUDE.md convention that AI-generated content must be visibly labeled.
- **AI error** (a `/chat` call fails) — the failed exchange shows an inline retry action; existing chat history is preserved, page doesn't crash.
- **Unknown course id** — course list is the source of truth; an unrecognized id shows a "course not found" state with a link back to the list.

## AI behavior

- **Inputs:** YouTube transcript (timestamped caption lines), conversation history, trigger type, target language, and — for on-demand questions — the student's typed message.
- **Outputs:** A single conversational reply (plain text) per call. No structured data, no side effects.
- **Fallback if AI service is unavailable:** `/chat` returns `502 { "error": "ai_unavailable" }`; the frontend shows an inline retry rather than pretending the AI answered. `/transcript` failures (no captions, unknown video id) are distinct, expected states, not silent failures.
- **Human confirmation:** N/A for this slice — the AI only produces chat replies for the student to read; it doesn't take any action, publish anything, or write to shared state, so the "no auto-execute irreversible actions" rule from `CLAUDE.md` isn't in play here. All AI replies are visibly labeled as coming from the AI teacher in the UI.
