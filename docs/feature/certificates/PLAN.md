# Beneficiary Certificates & Badges — Plan

## Idea

Passion to Serve's own event documentation lists two things as **"have to do"**:

> *Give certificate = Organizer send out certificate to the participants*
> *Beneficiary can sign up for course, and complete them (to get certificate)*

Neither was possible. Certificates were structurally volunteer-only:

```sql
CREATE TABLE public.certificates (
    volunteer_id INTEGER NOT NULL,   -- hard FK to volunteers
    hours        NUMERIC,            -- meaningless for a participant
    ...
```

The badge system added alongside it (`volunteer_badges`) is volunteer-only too. So a migrant
worker could attend every event and finish every course and receive nothing at all.

There was also **no moment at which an event ends**. The only completion action in the product was
a "Complete Event" button buried inside the Volunteers tab, which issued volunteer hours and never
touched the event row.

### Why this matters more than "achievements" usually do

For this audience a certificate is **proof of skill shown to an employer**. It is the tangible
output of the entire skill-enhancement programme, and it is what makes a course track feel like it
leads somewhere rather than being a playlist. It also gives the nonprofit's second
explicitly-unsolved problem — tracking what a beneficiary has completed — a visible artifact.

## Decisions taken

**Badge per lesson, certificate per track.** Finishing one video earns a badge; finishing every
lesson in a subject earns a printable certificate. A certificate for watching one YouTube video is
worth little to show an employer; a certificate for "Computer Literacy" is worth something. The
🏆 "Track complete" pill and its six translations already existed in `Courses.vue`, so the concept
was already in the product — it just awarded nothing.

**"Complete" stays a button press.** No quiz gate. Today a learner can open a lesson and press Mark
complete at zero seconds watched, so the certificate honestly says *"completed on <date>"* and
nothing more. Making it mean more requires server-side quiz grading with a stored score — the quiz
currently ships `correctIndex` to the browser and stores no attempt — plus a fallback for videos
with no captions, which cannot generate a quiz at all. Deliberately deferred; see *Not built*.

**Everything a certificate says is snapshotted at issue time.** This is the load-bearing decision
and the one most likely to be innocently undone. Track completion is `lessons done = lessons in
track`, and the right-hand side **grows** when staff add a lesson — which has already happened twice
(`migration_cooking_basics_track.sql`, `migration_digital_safety_track.sql`). Recomputed at read
time, adding a fourth lesson to a three-lesson track would silently revoke the certificate of
everyone who had already finished. The same applies to events, which can be renamed or deleted after
certificates go out. A row written once, carrying its own `completed_on`, cannot be withdrawn by a
later content edit.

**Per-lesson badges have no table.** A badge *is* a `beneficiary_course_progress` row — that table
already has `(beneficiary_id, course_id, completed_at)` with a composite primary key, which is
structurally identical to `volunteer_badges`. Deriving them means adding a course automatically
creates its badge, with no seed to drift. It also avoids a live regression: `volunteer/badges.model.js`
opens with an **unfiltered** `SELECT * FROM badge_definitions`, so beneficiary rows in that table
would appear as permanently-unearnable tiles on every volunteer's badge wall.

**One "End Event" button releasing everything.** Volunteer hours and participant certificates go out
together, in one transaction, behind a confirmation that itemises what is about to happen. The line
that matters most is *how many registered people will receive nothing because they were never marked
present* — the operator's last chance to notice they forgot to take attendance. It is counted
server-side, not from the table's rows, so it is true at the moment of clicking.

**Certificates are opt-in per event, defaulted by category.** Receiving donated goods at a
distribution drive is not an achievement, and a "Certificate of Participation" for it could read as
demeaning. The NGO's own documentation already draws this line — its post-execution steps list
certificates for distribution and skill enhancement but only an *acknowledgement* for wellness.
Category is a good default and a bad rule: roughly half the events in the database have no category
set. So the operator decides, and the category picks the starting state
(`skill_enhancement` on, everything else off, unknown off). Unknown defaults off deliberately — a
missing certificate costs one more click, an inappropriate one cannot be recalled.

**"Ended" means released, not "the clock passed".** Found during testing and it made the feature
useless in practice. `hasEventEnded` gated the Present? checkbox, unregister, and both
scan-attendance entry points on `end_ts`. But End Event only issues certificates to people marked
**present**, and marking attendance *is* post-event paperwork — an event finishing at 11pm gets
reconciled the next morning. For any event not reconciled in real time, the roster was already frozen
with nobody marked, and every participant would have received nothing. It now keys to `completed_at`,
so the roster locks at exactly the moment hours and certificates are released.

**No un-complete.** Undoing would mean revoking documents people may already have printed and
clawing back hours that badges were computed from. Re-running tops up instead, which covers the real
case — "I marked two more people present afterwards". Individual mistakes are revoked one at a time.

## Not built

- **A quiz gate.** See above. The largest and most consequential piece if the certificate ever needs
  to mean more than "clicked done".
- **`skills_taught` / `prerequisites` consumption.** The columns exist and the API accepts them, but
  nothing reads them and there is no UI. Course unlocking still runs off `order_in_track`. They are
  there so the dependency-graph work doesn't have to ask the NGO to enter the same data twice.
- **A per-person operator profile.** Certificates surface as a column in the event's members table,
  mirroring how `VolunteerTable` shows Hours Issued. A `/operator/member/:id` page would be the first
  operator→beneficiary profile surface in the product and is its own feature.
- **Migrating the volunteer certificate onto the shared component.** `CertificateSheet` fixes three
  real problems in `VolunteerCertificate.vue` (prints today's date rather than the earned date, has
  no on-screen preview at all, and collides with `VolunteerServiceRecord` over a global `@page`
  rule). It is left available for adoption rather than changed underneath a teammate's live feature.
