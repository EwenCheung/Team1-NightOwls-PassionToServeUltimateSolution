# Volunteer Shift Details — Plan

## Idea

A volunteer today opens **My Shifts** and sees a card with the event title, time, location, and a "Role" line. There is nothing to click. The role line reads `General Helper` or, more often, nothing at all — while the operator, looking at the same volunteer on the same event, sees the two or three concrete Kanban tasks that person is actually responsible for.

That gap is not cosmetic. It comes from two competing ideas of "role" living in the schema at once:

| Source | Meaning | Who reads it |
| --- | --- | --- |
| `volunteer_assignments.role` | free-text label typed by an operator | **volunteer** — `MyShifts.vue` |
| `event_tasks.assigned_volunteer_id` | the actual Kanban work they hold | **operator** — the people table and Kanban board |

The operator side already resolved this deliberately. From `backend/models/operator/volunteer_assignments.model.js`:

> "Role" for a volunteer isn't a separate field anyone fills in — it's whichever Kanban tasks they're currently "in charge of" for this event.

The volunteer side never got that treatment, so it still reads the field nobody fills in. Live data at time of writing:

- 7 volunteer assignments; **3** have `role` set, and all three say `General Helper`
- **5** Kanban tasks are assigned to volunteers
- **0** volunteer-facing endpoints expose those tasks — there is no `tasks` route under `/volunteer` at all

So one volunteer holds a real assigned task and a `null` role, and their own page shows them nothing.

### What it traces back to

The root `CLAUDE.md` Volunteer scope says:

> Manage the projects they've joined — **their responsibility**, their shift.

The "their shift" half exists. The "their responsibility" half was never built. This is a spec gap being closed, not new scope — which matters, because volunteer-side work is deliberately meant to stay small.

It also serves pain point #1 (coordination overhead interleaving across channels). Every "what am I actually doing on Saturday?" question a volunteer has to ask over WhatsApp is a message an organiser has to answer by hand.

## Plan

Small enough to be one sequence rather than phases.

1. **Surface each volunteer's own tasks.** Extend `GET /volunteer/shifts` to attach the volunteer's assigned Kanban tasks per shift, reusing the same grouping the operator model already does. Also fixes the card's role line, which can then show real work instead of `General Helper`.
2. **Add a shift detail modal.** Most of what it needs — `subheader`, `description`, `poster`, `operator_email` — is *already returned by `getShifts` and discarded by the frontend*, so this is largely a rendering job.
3. **Show open "needs help" tasks for that event** alongside their own, and let a volunteer claim an unassigned one.
4. **Let a volunteer mark their own task done**, moving it to `Done` on the operator's board.

## Decisions taken

**Volunteers can claim `needs_help` tasks directly.** Read-only visibility was rejected as showing a need with no way to meet it. An express-interest/approve queue was rejected as adding a review surface for a team that is already short-staffed — the thing this platform is supposed to reduce. Claiming self-assigns immediately.

> **Superseded — see `docs/feature/volunteer-task-interest/PLAN.md`.** Self-claiming was replaced by express-interest. Two reasons: the review surface it was rejected for turned out to already exist (the operator's assignment picker), and first-come-first-served made the AI match score decorative. `needs_help` no longer gates who may offer for a task. The rest of this document still holds.

Worth flagging: `needs_help` currently drives an operator-side AI "top pick" suggestion (`TaskCard.vue` shows a suggested volunteer for unassigned needs-help tasks). Self-claiming now runs *alongside* that flow rather than replacing it — the operator can still assign whoever the AI suggested, and a claimed task simply stops appearing as unassigned. These are two paths to the same outcome and both stay.

**Marking done moves the task straight to `Done`.** No confirmation queue, same reasoning. If it wasn't really finished the operator drags it back, which is cheaper than every volunteer completion waiting on a review step.

**Volunteers see the whole board, read-only.** This reversed an earlier decision after the team argued it out, and the reasoning matters more than the outcome.

The first version showed a volunteer only their own tasks plus ones flagged `needs_help`, on the grounds that the board carries operator planning. That premise was challenged on review, and it doesn't survive: at this nonprofit the logistics *are* carried out by volunteers, so they are the committee doing the work, not outsiders looking in. A Kanban board is a list of work that needs doing, and a board the doers can't see is a coordination tool that excludes the coordinators.

The opt-in version was also worse on its own terms: it made "volunteers can't help" the default state and charged the operator a click per task to undo that — on a platform whose purpose is removing operator overhead.

What differs between the roles is what you can **change**, not what you can see. Volunteers still only move tasks assigned to them and only claim tasks flagged `needs_help`.

They get the same three-column board rather than a simplified checklist. A checklist was built first and rejected on review: the argument for it was that volunteers are on phones and can only tick things off, but plenty are on laptops, and dragging is how you say "I've started this" without inventing a second vocabulary for the same three states. The board is a separate component from the operator's, so the operator board never grows role-permission logic; the columns stack on phones.

**Why there is no per-task privacy flag.** The counter-argument was that some tasks are sensitive. Mostly they aren't, and the ones that are usually aren't event logistics at all, so they'd never reach this board. The one category that genuinely survives is **tasks about people** — replacing a volunteer who keeps missing shifts, or raising lateness with someone: real work, event-scoped, and precisely what the person named shouldn't read.

That still doesn't justify a flag. A privacy tickbox costs a decision on *every task forever* to cover something rare, and it doesn't address the actual failure mode — which is not "operators keep secrets" but "an operator writes something sensitive **without realising volunteers can read it**". Surprise is the risk, so the fix is to remove the surprise: the Kanban board carries a line saying volunteers on this event can see these tasks. One line, no schema, no recurring decision, and it makes "just don't put it there" work by design rather than by luck.

This also matches the precedent in `docs/feature/event-publish-workflow/PLAN.md`, where a fuller status lifecycle was rejected for not tracing back to a pain point the nonprofit named. Privacy isn't one of their two stated problems either.

**Residual risk, accepted:** an operator who reads the notice and writes something sensitive anyway will have it seen by volunteers on that event.

**If that becomes real**, the design is `event_tasks.is_private` boolean default `false`, a lock toggle on the task card beside "Needs help", and one clause in the volunteer query — about an hour's work. The thinking is done; it just isn't worth paying for yet.

## Open questions

- **Ownership.** Yan Yee owns Volunteer end to end; Bryan owns the logistics/Kanban side this reads and writes. The work sits across that line and needs one of them to hold it — raised here rather than resolved silently.
- **Completed shifts are invisible.** `getShifts` filters `status IN ('pending','confirmed')`, so a finished shift vanishes from My Shifts entirely — no history. Adjacent rather than part of this feature, but it interacts with hours/certificates, which count completed work. Worth deciding whether it gets fixed here or separately.
- **Claim races.** Two volunteers claiming the same needs-help task at once — the loser should get a clear "already taken" rather than a silent overwrite. Handled in SPEC, noted here because it's the kind of thing that only shows up under demo conditions.
