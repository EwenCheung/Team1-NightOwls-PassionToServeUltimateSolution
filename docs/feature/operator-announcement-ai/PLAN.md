# Operator announcement AI assist

## The idea

Operators write announcements from scratch on `/operatorannouncement` — a
title, a body, then manually pick an audience out of five values (two of
which only make sense with an event attached) and a type. This mirrors two
gaps already solved on the event-creation form: no help turning rough notes
into good copy, and no help filling in the surrounding fields once the body
says what it needs to say.

Two AI buttons, same shape as `NewEventForm.vue`'s already-shipped pair:

- **Rewrite with AI** — turns the body into clearer, more inviting copy.
- **Fill in details with AI** — suggests title, audience, and type from the
  body, filling only what's still empty.

Alongside this, two adjacent asks from the same conversation:

- The DB columns backing title/description were `VARCHAR(30)`/`VARCHAR(250)`
  with no product reason behind the specific numbers — widened to `TEXT`.
- The announcement modal was cramped; enlarged to match the room the New
  Event form gives itself.

## Why it's worth building

Same rationale as the event-creation AI assist: this is a hackathon judged
partly on whether AI cuts real administrative load, and announcement
authoring is the same "operator facing a blank field" moment the platform
already treats as worth automating elsewhere. Consistency also matters here
— an operator who's used "Fill in details with AI" on event creation
shouldn't have to relearn a different interaction for announcements.

## Plan

Single phase, no sequencing needed — this is small and fully precedented:

1. Widen `announcements.title`/`description` to `TEXT` (migration + `database.sql`).
2. Strip the now-obsolete char limits/counters from `AnnouncementForm.vue`,
   simplify the title/description truncation in
   `createNewEventAnnouncement` (PR #15's publish-and-announce path) since
   it existed only to survive the old column widths.
3. Enlarge the modal.
4. Backend: `POST /operator/announcements/rewrite-description`,
   `POST /operator/announcements/autofill-details` — same OpenAI-prompt
   shape as the event-form endpoints.
5. Frontend: wire the two buttons into `AnnouncementForm.vue`.
