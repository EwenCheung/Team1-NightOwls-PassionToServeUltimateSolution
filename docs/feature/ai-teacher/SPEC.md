# AI Teacher (YouTube-based) — Spec

## Scope

**In:**
- Given a YouTube video URL, extract its caption transcript.
- A chat interface where the beneficiary can ask questions about the video, answered using the transcript as grounding context.
- Proactive AI explanations: triggered when the video is paused (after a 30s-since-last-proactive-message cooldown) covering the segment just watched, and once when the video ends (a recap of the whole transcript).
- A language picker; the AI's replies (proactive and on-demand) come back in the selected language. The video itself is not translated/dubbed.
- Graceful handling when a video has no captions available.

**Out (explicitly, for this slice):**
- Speech-to-text input for the student (typed chat only for now).
- AI-generated notes (Ada's ownership, separate feature).
- Persisting chat history or progress across page reloads/sessions — everything is in-memory in the Vue component for this slice.
- Course/learning-route sequencing, prerequisites, goal-setting (Michelle's ownership — this feature is just the "teach one video" unit those flows would eventually call into).
- Non-YouTube video sources.
- Chapter-aware segmentation beyond simple timestamp windowing (no manual chapter markers, no video analysis).

## Data model

No new tables. No Supabase schema changes. This feature is stateless server-side by design — all state (transcript, conversation history, language) is held client-side in the Vue component for the duration of the page session.

## API / interface

### Python service (`ai_teacher_service/`, FastAPI)

```
POST /transcript
  Request:  { "youtubeUrl": string }
  Response: 200 { "videoId": string, "transcript": [{ "start": number, "duration": number, "text": string }] }
            422 { "error": "no_captions" }
            400 { "error": "invalid_url" }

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
POST /api/beneficiary/ai-teacher/transcript  → forwards to Python /transcript, passes response through unchanged
POST /api/beneficiary/ai-teacher/chat        → forwards to Python /chat, passes response through unchanged
```

No auth/session logic beyond whatever the existing beneficiary route tree already applies — this feature doesn't introduce new access-control rules.

## UI

New page: `frontend/src/pages/Beneficiary/AiTeacher.vue`, reached with a YouTube URL (query param or route param — wired up to whatever course entry point calls it; for this slice it can be opened standalone with a URL for testing).

States:
- **Loading** — video ID resolving, transcript fetch in flight. Skeleton/spinner, no chat input yet.
- **No captions** — explicit message: "This video doesn't have captions, so the AI teacher can't teach from it yet." No chat panel shown. This is a real, expected outcome, not an error page.
- **Ready** — YouTube IFrame player + chat panel + language picker. Proactive messages appear inline, visually tagged (e.g. a small "AI" badge distinct from user-asked replies) per the CLAUDE.md convention that AI-generated content must be visibly labeled.
- **AI error** (a `/chat` call fails) — the failed exchange shows an inline retry action; existing chat history is preserved, page doesn't crash.

## AI behavior

- **Inputs:** YouTube transcript (timestamped caption lines), conversation history, trigger type, target language, and — for on-demand questions — the student's typed message.
- **Outputs:** A single conversational reply (plain text) per call. No structured data, no side effects.
- **Fallback if AI service is unavailable:** `/chat` returns `502 { "error": "ai_unavailable" }`; the frontend shows an inline retry rather than pretending the AI answered. `/transcript` failures (no captions, invalid URL) are distinct, expected states, not silent failures.
- **Human confirmation:** N/A for this slice — the AI only produces chat replies for the student to read; it doesn't take any action, publish anything, or write to shared state, so the "no auto-execute irreversible actions" rule from `CLAUDE.md` isn't in play here. All AI replies are visibly labeled as coming from the AI teacher in the UI.
