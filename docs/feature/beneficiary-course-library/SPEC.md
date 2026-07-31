# Beneficiary Course Library, Progression & AI Notes — Spec

## Scope

**In:**
- Beneficiary course library page: 3 literacy tracks (computer / language / financial), each an ordered list of courses.
- Locked/available/completed status per course, driven by a linear per-track prerequisite chain.
- Course detail page with embedded YouTube video and a "mark complete" action.
- On-demand AI notes generation per course, cached after first generation, visibly labeled AI-generated.
- Simple "what's next" indicator (next unlocked course, or track-complete state).

**Out (explicitly, so it doesn't get re-litigated):**
- AI teacher / conversational explanation of course content — Ewen's piece.
- Speech-to-text input — Ewen's piece.
- Initial goal-setting / "what do you already know" intake — Michelle's piece (Beneficiary profile/planning).
- Event sign-up — Michelle's piece.
- Dynamic YouTube search/import — static hand-picked list only for MVP.
- Personalized (per-beneficiary) notes — notes are cached per course, shared across all viewers.
- Cross-track recommendations (e.g. "since you finished computer literacy, try financial literacy") — each track progresses independently for MVP.

## Data model

New tables (exact SQL to be written against whatever DB is live at implementation time — Neon Postgres today per root `CLAUDE.md`, Supabase once the migration lands):

**`courses`**
- `id` (pk)
- `track` (enum/text: `computer_literacy` | `language_literacy` | `financial_literacy`)
- `order_in_track` (int) — position within the track, determines unlock order
- `title` (text)
- `description` (text)
- `youtube_video_id` (text) — just the video ID, embed URL built from it
- `created_at`

**`beneficiary_course_progress`**
- `id` (pk)
- `beneficiary_id` (fk → beneficiaries)
- `course_id` (fk → courses)
- `status` (enum: `locked` | `available` | `completed`)
- `completed_at` (timestamp, nullable)
- Unique on (`beneficiary_id`, `course_id`)
- Note: a row only needs to exist once a course becomes `available` or `completed`; a course with no row and `order_in_track` > 1 is implicitly `locked` unless the previous course's row is `completed`.

**`course_notes`**
- `id` (pk)
- `course_id` (fk → courses, unique — one cached note set per course)
- `content` (text or jsonb — structured notes: summary + key points)
- `generated_at` (timestamp)
- `status` (enum: `ready` | `failed`) — so a failed generation doesn't get treated as a permanent cache hit

RLS (once on Supabase): beneficiaries can read all `courses`, read/write only their own `beneficiary_course_progress` rows, read (not write) `course_notes`.

## API / interface

- `GET /beneficiary/courses` — all courses grouped by track, each annotated with the calling beneficiary's status (`locked`/`available`/`completed`).
- `GET /beneficiary/courses/:id` — single course detail + status.
- `POST /beneficiary/courses/:id/complete` — marks current course completed for this beneficiary, unlocks next `order_in_track` course in the same track (creates/updates its progress row to `available`).
- `GET /beneficiary/courses/:id/notes` — returns cached notes if `status = ready`; if none exist yet, returns a "not generated" state (frontend then shows the "Generate Notes" button).
- `POST /beneficiary/courses/:id/notes/generate` — fetches transcript, calls AI provider, writes to `course_notes`, returns the result. Idempotent-ish: if notes already `ready`, just returns the cached row instead of re-generating.

## UI

**Course Library page** (`/beneficiary/courses`)
- 3 track sections, each showing its ordered courses as cards.
- Loading: skeleton cards while `GET /beneficiary/courses` resolves.
- Empty: shouldn't happen once seeded, but show "Courses coming soon" per track defensively.
- Locked course card: greyed out, lock icon, "Complete [previous course title] to unlock."
- Available/completed: normal card, checkmark if completed.
- "What's next" banner at top: next available course across all tracks, or "All caught up" if everything available is done.

**Course Detail page** (`/beneficiary/courses/:id`)
- Embedded YouTube video.
- "Mark as complete" button (disabled/hidden if already completed).
- AI Notes panel below the video:
  - Not yet generated: "Generate Notes" button + explanation of what it does.
  - Generating: loading state (this is a live AI call, can take a few seconds).
  - Ready: notes displayed, clearly labeled "AI-generated" per root `CLAUDE.md` UI convention.
  - Failed: error message + retry button, never a silent blank panel.

## AI behavior

- **Input:** video transcript text for the course's YouTube video (source TBD — see PLAN.md open questions).
- **Output:** structured notes — a short summary plus a bulleted list of key points/takeaways.
- **Fallback if AI service unavailable/errors:** `course_notes.status = failed`, UI shows retry state, never blocks the rest of the page (video and progression still work fully without notes).
- **Human confirmation:** none required to *generate* notes (it's a read-only, non-destructive action, the beneficiary explicitly requests it by clicking). Nothing in this feature auto-sends, publishes, or deletes anything, so no confirmation gate is needed per root `CLAUDE.md` convention.
