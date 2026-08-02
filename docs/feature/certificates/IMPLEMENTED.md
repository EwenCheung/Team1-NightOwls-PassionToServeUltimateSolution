# Beneficiary Certificates & Badges — What exists

*For a teammate who wasn't involved.*

## The one-paragraph version

Beneficiaries can now earn things. Finishing a lesson earns a **badge**; finishing every lesson in a
subject earns a printable **Certificate of Completion**; attending an event can earn a **Certificate
of Participation**, issued by the organiser. Operators got a real **End Event** action that releases
volunteer hours and participant certificates together and stamps the event as completed. Before
this, `certificates.volunteer_id` was `NOT NULL` with a hard FK, so a beneficiary could not be
issued anything at all.

## Where to find it

| Who | Where |
| --- | --- |
| Beneficiary | Courses → **Achievements** tab (`/achievements`) |
| Beneficiary | Finishing a subject's last lesson pops the certificate immediately |
| Operator | Event action row → **End Event** |
| Operator | Event → Members tab → **Certificate** column |

## How an event certificate happens

```mermaid
sequenceDiagram
    participant O as Operator
    participant API as POST /operator/events/:id/complete
    participant DB as Supabase
    participant B as Beneficiary

    O->>API: GET completion-preview
    API-->>O: 2 present · 1 NOT present · 2 volunteers × 2h
    Note over O: confirmation shows who gets nothing<br/>+ certificate checkbox (defaulted by category)
    O->>API: confirm { issue_certificates: true }

    rect rgb(240,248,255)
    Note over API,DB: one transaction
    API->>DB: volunteer hours (WHERE NOT EXISTS)
    API->>DB: certificates for present only (ON CONFLICT DO NOTHING)
    API->>DB: assignments → completed
    API->>DB: events.completed_at = COALESCE(completed_at, NOW())
    end

    API->>DB: announcement, only if certificates_issued > 0
    API-->>O: { certificates_issued, volunteers_issued, hours_total }
    B->>B: Achievements → print
```

Pressing it again is safe and useful: it tops up anyone marked present since, and issues nothing to
anyone who already has theirs.

## Things to understand before changing this

**Certificates are snapshots. Never recompute them.** Track completion is `lessons done = lessons in
track` and the right side *grows* when staff add a lesson. If completion were evaluated at read time,
adding a fourth lesson to a three-lesson track would silently revoke the certificate of everyone who
had already finished it. Same for events, which can be renamed or deleted. `title`, `subtitle`,
`context_json` and `completed_on` are written once, at the moment the award is earned.
`isTrackComplete()` in `Courses.vue` stays as-is for the progress pill but is **not** the source of
truth.

**Badges have no table.** A badge is a `beneficiary_course_progress` row. Adding a course
automatically adds its badge and its locked slot. Do not add beneficiary rows to `badge_definitions`
— `volunteer/badges.model.js` reads that table **unfiltered**, so they would show up as
permanently-unearnable tiles on every volunteer's badge wall.

**`hasEventEnded` means "released", not "the clock passed".** It reads `completed_at`. Keyed to
`end_ts` it froze the attendance roster the moment the scheduled end time passed — but marking
attendance *is* post-event paperwork, and End Event only certifies people marked present, so for any
event not reconciled in real time nobody could ever be certified. `EventDetailsModal` has its own
`hasEventEnded` governing beneficiary signup; that one is genuinely about the clock and is untouched.

**Certificates are opt-in per event.** Defaulted from category — `skill_enhancement` on, everything
else off, unknown off. Receiving donated goods is not an achievement, and the NGO's own docs give
wellness sessions an acknowledgement rather than a certificate. Roughly half the events have no
category, which is why this is a default and not a rule.

**`useEventStore.getStudentsRegistered` maps a field whitelist.** Anything the backend adds and that
map omits is dropped silently, with no error anywhere. `certificate_id` and `certificate_issued_at`
had to be added there.

**Keep tone and voice out of prompts, and dates out of certificate components.** `CertificateSheet`
takes `issuedOn` as a required prop precisely because the volunteer sheet computes `new Date()` at
setup and therefore reprints the wrong year.

## Files

| Area | Files |
| --- | --- |
| Schema | `migration_beneficiary_certificates.sql`, `database.sql` |
| Seed | `seed_certificate_demo.sql` — a ready-to-end event, safe to re-run |
| Award logic | `models/beneficiary/courses.model.js` (`awardTrackCertificate`), `models/operator/events.model.js` (`completeEvent`, `getCompletionPreview`, `certificatesDefaultFor`) |
| Issue/read | `models/operator/beneficiaryCertificates.model.js`, `models/beneficiary/awards.model.js` |
| Shared guard | `helpers/assertOwnsEvent.js` |
| Certificate UI | `components/Certificate/{CertificateSheet,CertificatePreviewModal,TrackCompleteModal}.vue` |
| Pages | `pages/Beneficiary/Achievements.vue`, `components/Modal/EndEventModal.vue` |

## Not built

- **Quiz gating.** "Complete" is still a button press; the certificate honestly says *completed on
  \<date\>*. Meaning more requires server-side grading, a stored score, and a fallback for videos
  with no captions.
- **`skills_taught` / `prerequisites`.** Columns exist, API accepts them, nothing reads them.
  Unlocking still runs off `order_in_track`.
- **A per-person operator profile.** Certificates appear as a column in the event's members table.
- **Volunteer certificate migration.** `CertificateSheet` fixes three real bugs in
  `VolunteerCertificate.vue` — wrong date on reprint, no on-screen preview, and a global `@page`
  collision with `VolunteerServiceRecord`. It is available to adopt; that flow was left untouched.

## Known-adjacent bugs found, not fixed

- `Profile.vue:459` — `} catch (e) {I`. A stray character throws a `ReferenceError` inside the catch,
  masking the real error and leaving `errorMsg` unset, so a failed profile load renders blank.
- `certificates.certificate_url` is a dead column, never written by any code path.
- Sessions survive an `AUTH_DISABLED` flip. `requireAuth.js` writes the dev user into
  `req.session.user`, which persists in the session store — restarting the server is not enough,
  the issued cookie still resolves. `GET /auth/logout` clears it. Worth knowing before a live demo.
