# Operator People Management — Spec

## Scope

**In:** a Volunteers tab per event (view/remove), auto-confirmed capacity-checked self-signup, operator-recorded service hours per volunteer per event.

**Out (explicit, not built this pass):**
- WhatsApp/Twilio broadcasting to recruit volunteers — currently unowned in the team's division of work; noted here so it isn't silently dropped, not because it isn't worth doing.
- Operator directly assigning a specific volunteer to an event (bypassing self-signup) — considered and rejected; adds an approval-style bottleneck the nonprofit doesn't need (volunteers are the scarce resource, not signups).
- An approval queue for pending signups — same reasoning, signups auto-confirm instead.
- Certificate PDF generation/printing — only the underlying hours record is written; producing the actual certificate file is separate, unbuilt work.

## Data model

No new tables. Two existing tables get their first real usage from the operator side:

- `volunteer_assignments` — already exists, already used by volunteer self-signup. This feature adds the operator-facing read/remove path (existing `/operator/volunteer-assignments/:eventId` GET and `/:assignmentId` DELETE endpoints) and fixes a missing ownership check on `updateAssignment`/`deleteAssignment` (they didn't verify the assignment's event belongs to the calling operator — now they do, matching the pattern every other operator model uses).
- `certificates` (`certificate_id`, `volunteer_id`, `event_id`, `hours`, `certificate_url`, `issued_at`) — exists in schema, previously only read from the volunteer side (`getCertificates`, `getHoursSummary`). This feature adds the write path from the operator side.

Behavior change to existing code: `backend/models/volunteer/opportunities.model.js` `signUp()` now inserts `status: 'confirmed'` (was `'pending'`) and rejects with 409 if `num_volunteers >= max_volunteers` at signup time (previously unenforced).

## API / interface

New, under `/operator/certificates` (mounted alongside the other operator sub-routers, inherits `requireAuth("operator")`):
- `POST /operator/certificates/issue` — `{ event_id, volunteer_id, hours }`, ownership-checked, inserts into `certificates`.
- `GET /operator/certificates/event/:eventId` — list hours already issued for that event, so the UI can show "already recorded" state per volunteer.

Reused as-is (after the ownership-check fix):
- `GET /operator/volunteer-assignments/:eventId`
- `DELETE /operator/volunteer-assignments/:assignmentId`

Changed:
- `POST /volunteer/opportunities/:eventId/signup` (existing volunteer-side endpoint) — same request/response shape, different internal behavior (auto-confirm + capacity check).

## UI

`Events.vue` gets a tab toggle: **Beneficiaries** (existing table, extracted unchanged into `BeneficiaryTable.vue`) / **Volunteers** (new `VolunteerTable.vue`). Volunteer table columns: Name, Phone, Skills, Languages, Status, Hours-so-far, Actions (Remove, Assign Hours — small inline number input + button per row).

States:
- **Loading:** same pattern as the existing beneficiary table (page-level `LoadingScreen` already used in `Events.vue`).
- **Empty:** "No volunteers yet" placeholder, matching the existing "No response yet" beneficiary empty state.
- **Error:** toast on failed remove/assign-hours action, same `useToast()` pattern used throughout `Events.vue`.

## AI behavior

Not applicable — no AI in this feature.
