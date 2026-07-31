# Operator People Management — Plan

## Idea

Answers the Operator role's other named feature in the root `CLAUDE.md`: *"People management dashboard/table — who signed up, who volunteered, assign service hours to volunteers."* Today the operator can only see beneficiaries registered for an event (`Events.vue`'s inline table); there is no equivalent view for volunteers, and no way to record service hours toward a volunteer's certificate.

## Plan

- Volunteer self-signup (already built, volunteer-side) changes from `pending` to **auto-confirmed on signup**, capacity-checked against the event's `max_volunteers`. No operator approval queue, no direct-assign action, no QR-based interest flow — self-signup is the only entry point, matching how the app already works for beneficiaries.
- Add a **Volunteers tab** next to the existing Beneficiaries table on the event detail page, listing volunteers assigned to that event with a remove action and an **Assign Hours** action.
- Assign Hours writes a row into the existing `certificates` table (`hours`, `event_id`, `volunteer_id`) — this is what the volunteer's own certificate/hours-summary view already reads from, so no volunteer-side changes are needed for this to show up for them.
- Fix a pre-existing gap found during planning: `volunteer_assignments` update/delete didn't verify the assignment belongs to the calling operator's event (every other operator model does this check). Fixed as part of this work since the Volunteers tab depends on these exact functions.

## Open questions

- None blocking. WhatsApp/broadcast-based volunteer recruitment was discussed and explicitly deferred — see SPEC.md's "Out of scope."
