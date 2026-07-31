# Beneficiary Course Library, Progression & AI Notes — Plan

## Idea

Beneficiaries (migrant workers) need a way to browse and take skill-enhancement courses (computer literacy, language literacy, financial literacy), sourced from YouTube video content, with the platform doing two things a spreadsheet/WhatsApp can't:

1. Track which courses depend on which, and what a beneficiary has actually completed — this is pain point #2 named directly in the root `CLAUDE.md`: *"there is a need to track dependency in the courses that a benefactor has attended. This is a problem that is yet to be solved."*
2. Turn passive video-watching into something closer to a lesson, via AI-generated notes — the "career-coach, not content library" framing from the product thesis: don't just hand beneficiaries a video, help them retain it.

This owns the AI notes + course progression slice specifically (per team ownership in root `CLAUDE.md`). The AI teacher (conversational explanation) and speech-to-text are Ewen's; goal-setting/skill intake and event sign-up are Michelle's. This feature needs a page for courses to live on, so it includes the course library/browse UI as the container, but keeps that UI minimal, the value-add is progression tracking and notes, not the browsing experience itself.

## Plan

### Phase 1 — Data model + seed content
- Define `courses`, `beneficiary_course_progress`, `course_notes` tables (see SPEC.md).
- Hand-pick a static list of ~6-9 YouTube videos across the 3 tracks (computer/language/financial literacy), 2-3 per track, ordered linearly within each track.
- Seed script or SQL insert for the above.

### Phase 2 — Course Library UI
- Beneficiary-facing page: 3 tracks, each showing its ordered course list.
- Per-course status badge: locked / available / completed, driven by linear prerequisite logic (finish course N to unlock N+1).

### Phase 3 — Course Detail page
- Embedded YouTube video (iframe embed, no API key needed for basic embed).
- "Mark as complete" action — unlocks the next course in that track.
- Entry point into AI notes (Phase 4).

### Phase 4 — AI Notes (on-demand, cached)
- "Generate Notes" button on the course detail page.
- First click: fetch transcript for the video, send to AI provider, get back structured notes, save to `course_notes`, display.
- Subsequent views (any beneficiary): serve cached notes instantly, no repeat AI call.
- Visibly labeled "AI-generated" per root `CLAUDE.md` conventions.
- Fallback if transcript or AI call fails: show a clear error state with a retry button, never a silent blank state.

### Phase 5 — Progression polish
- Simple "what's next" surfaced on the library page (next unlocked course, or "track complete").
- Confirm unlock logic fires correctly across all 3 tracks.

## Open questions

- Transcript source: YouTube's own caption/transcript API (via a library like `youtube-transcript`) vs. manually pasting transcripts for the hand-picked videos. Manual is more reliable for a 2-day build if auto-fetch turns out flaky, worth a quick spike in Phase 1.
- AI provider/key: not yet confirmed to be available (see conversation) — build the notes feature behind a clean service boundary so it's a drop-in once a key exists.
- Should notes be shared across all beneficiaries per course (current assumption, matches "cached" decision) or personalized per beneficiary? Current spec assumes shared/cached for speed; personalization is future work, not MVP.
