# Beneficiary Certificates & Badges — Spec

## Scope

**In**
- `beneficiary_certificates` — one table, two kinds (`event` | `track`)
- `events.completed_at` / `completed_by` — real event completion
- Track certificate awarded at write time inside `markComplete`
- End Event: volunteer hours + participant certificates + completion stamp, one transaction
- Per-lesson badges, derived (no table)
- Beneficiary Achievements page; operator Certificate column

**Out**
- Quiz gating and stored scores
- `skills_taught` / `prerequisites` consumption — captured, not read
- A per-person operator profile page
- Any change to `VolunteerCertificate.vue` / `VolunteerServiceRecord.vue`
- Un-completing an event

## Data model

```sql
CREATE TABLE public.beneficiary_certificates (
    certificate_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    beneficiary_id INTEGER NOT NULL,
    kind           TEXT    NOT NULL,   -- 'event' | 'track'
    event_id       INTEGER,            -- kind='event'
    track          TEXT,               -- kind='track'
    title          TEXT NOT NULL,      -- snapshot
    subtitle       TEXT,               -- snapshot
    context_json   JSONB,              -- snapshot
    completed_on   DATE NOT NULL,      -- event date, or date of the final lesson
    issued_by      INTEGER,            -- operator; NULL for self-earned track certs
    issued_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_bc_event ON ... (beneficiary_id, event_id) WHERE kind='event';
CREATE UNIQUE INDEX uq_bc_track ON ... (beneficiary_id, track)    WHERE kind='track';
```

Plus `course_tracks.icon`, and `events.completed_at` / `completed_by`.

### Three constraints that must not be "tidied up"

- **`bc_target_chk` does not require `event_id IS NOT NULL` for `kind='event'`.** `ON DELETE SET
  NULL` fires when an event is deleted; a stricter CHECK would make `DELETE FROM events` raise a
  constraint violation and break operator event deletion.
- **Do not replace the partial indexes with a generated `award_key` column.** SET NULL recomputes it
  identically for every deleted event, so the second deletion raises a unique violation.
- **`ON CONFLICT` must repeat the partial index predicate** —
  `ON CONFLICT (beneficiary_id, event_id) WHERE kind = 'event' DO NOTHING`. Without it Postgres
  errors with *"no unique or exclusion constraint matching the ON CONFLICT specification"*.

### Idempotency

| Award | Guard |
| --- | --- |
| Participant certificate | `uq_bc_event` partial unique index + `ON CONFLICT DO NOTHING` |
| Track certificate | `uq_bc_track`, same |
| Volunteer hours | `INSERT … SELECT … WHERE NOT EXISTS (…)` |
| `completed_at` | `COALESCE(completed_at, NOW())` — re-running keeps the original |
| Announcement | only created when `certificates_issued > 0` |

Volunteer hours use `WHERE NOT EXISTS` rather than a unique index deliberately. `certificates` has
no unique constraint and adding one now would **fail against duplicates already in the live
database** — and deduping them would change volunteers' hour totals and could revoke badges computed
from those sums. This guard fixes the long-standing double-issue bug with no migration and no
dedupe.

## API

```
POST   /operator/events/:id/complete              { volunteers?, issue_certificates? }
GET    /operator/events/:id/completion-preview
GET    /operator/certificates/event/:id/beneficiaries
DELETE /operator/certificates/beneficiary/:certificateId
GET    /beneficiary/awards
GET    /beneficiary/awards/certificates/:certificateId
```

`issue_certificates` is read **only when it is an actual boolean**, so an absent field means "use the
category default" rather than "false". The default lives on the server and is reported by the
preview, so the rule is in one place — but the frontend sends the flag **explicitly** on confirm,
because the operator saw a ticked or unticked box and the release must do what the box said.

`{ certificates_issued: 0, already_had: 3 }` is a **success**, not an error.

Certificates are always intersected with `present = TRUE` **server-side**. `registrations.present`
defaults to `false`, and a participation certificate for a no-show is the one failure that damages
the nonprofit's credibility.

Completion is gated on `start_ts > NOW()` → 400, **not** `end_ts`: a multi-day workshop's organiser
reasonably closes out before the formal end, and gating on `end_ts` would make seeded demo events
un-endable. Certificates are dated `end_ts::date` regardless, so the document is honest even when
the button is pressed early.

## Notification

One announcement per issuing action, `type = 'update'` (the type column is a PG enum and four
frontend switch statements map it to a label and colour, so `ALTER TYPE` would need five edits).

Audience is a new **`event_attendees`** — plain TEXT validated in app code, so no migration.
`event_participants` is wrong here: it matches *registration*, so it would tell no-shows their
certificate is ready. The predicate is gated on `r.present` in `visibleToBeneficiary` **and** in the
two hardcoded `a.audience IN (…)` lists in `getRegisteredAnnouncements` — miss the latter and the
announcement appears in the "All" tab and vanishes from "My events".

## UI states

| Surface | State | Behaviour |
| --- | --- | --- |
| End Event button | event not started | disabled, tooltip names the start time |
| | ready | primary, "End Event" |
| | released | ghost, "Ended \<date\>", still clickable to top up |
| Confirmation | loading | skeleton, confirm disabled |
| | anyone not present | coral warning naming the count |
| | event not yet over | sun warning naming the end time |
| Certificate column | issued | `✓ 2 Aug 2026` |
| | present, not issued | `Not issued` |
| | not present | `—` |
| Badge medallion | earned | filled, coloured, numbered |
| | locked | dashed, greyscale, `?` |

Three states on the certificate column, not two: collapsing "present but not issued" into the same
dash as "didn't attend" hides the operator's actual work queue.

## Certificate rendering

`CertificateSheet.vue` — a new generalised component, not a refactor of the volunteer one.

- `issuedOn` is a **required prop** fed from the persisted date. `VolunteerCertificate` computes
  `new Date()` at setup, so reprinting a 2026 certificate in 2027 prints 2027.
- Visual styles live in **base CSS**, not inside `@media print`. The volunteer sheet is
  `display:none` on screen, so there is no preview: a learner taps Print, a system dialog appears
  over a page where visibly nothing happened, and cancels.
- Printing **teleports the sheet to `<body>`** so every sibling can be hidden. A fixed overlay left
  in the page tree produces trailing blank pages when the page behind is taller than one sheet.
- The `@page` rule is injected **transiently** and removed on `afterprint`. `@page` cannot be scoped
  — `scoped` mangles class selectors, not at-rules — which is why `VolunteerCertificate` (landscape)
  and `VolunteerServiceRecord` (portrait) currently collide.
- `print-color-adjust: exact`, without which Chrome prints the border and headings in black and
  white by default.

**The document is English on purpose** while the surrounding UI is translated into six languages.
The sheet is set in a serif face with no Tamil, Bengali or Burmese glyphs, so a translated
certificate would print as tofu boxes — and the reader is an employer or agency in Singapore, not the
learner. Every string is a prop, so a bilingual variant is later a prop change rather than a rewrite.

## Risks

| Risk | Mitigation |
| --- | --- |
| Someone makes track completion a recomputed boolean | Documented here and in the migration header; the persisted row is the record |
| Certificate for a no-show | `present = TRUE` enforced server-side, not by the client |
| Double-issue on double-click | DB-level guards on all four writes |
| New backend fields silently dropped | `useEventStore.js` maps a field **whitelist**; anything not listed is lost with no error |
| Certificates for a distribution drive | Opt-in, defaulted off unless `skill_enhancement` |
