# Volunteer Task Interest — Plan

## Idea

A volunteer opening a shift today sees the event's Kanban board and can **claim** any task the operator flagged `needs_help`. Claiming self-assigns instantly, first-come-first-served. Everything else on the board is inert.

Two things are wrong with that, and they're connected.

**1. The gate is backwards.** `needs_help` is an operator opt-in. Until someone ticks it, a task nobody is assigned to shows a padlock and the word "unassigned" — which reads as *nobody has this and you can't have it either*. On the live board for event 36, "Confirm final headcount" sat unassigned, unflagged, and locked. The default state was "volunteers can't help", on a board whose work volunteers do.

**2. First-come-first-served makes the match score decorative.** The volunteer selling point in `CLAUDE.md` is the AI role-match score — interest, skills, language, availability → % match, used "to get more out of a limited pool". But under self-claiming, whoever taps first gets the task. The score is displayed to the operator and never influences an outcome. The one place it could do real work — deciding who does what — was the one place it wasn't consulted.

Ewen put the alternative plainly in the team thread:

> All volunteer should be allow to see what they can help out with … they can list their interest on which work they want to do. Then in the operator there, they can choose who will be assigned to this work.

That's the change: **volunteers offer, the operator decides.**

### What it traces back to

Pain point #1 — *"Communication between different events interleave. It's harder to track which event thread has been responded to / handled and which is pending."*

"Who's free to do the refreshments?" is exactly one of those threads. Today it's a WhatsApp broadcast, replies scattered across chats, cross-referenced by hand. Interest turns it into a list attached to the task itself: the operator opens the card and sees who offered, ranked by fit. The thread stops interleaving because it stops being a thread.

It also makes the role-match score load-bearing rather than ornamental, which is what `CLAUDE.md` says the volunteer role's AI is for.

## Plan

One sequence, small enough not to need phases.

1. **`task_interests` table** — `(task_id, volunteer_id)` PK, nothing else. Interest is binary.
2. **Volunteer API** — `POST/DELETE /volunteer/tasks/:taskId/interest`. Remove the claim endpoint.
3. **Re-bucket the volunteer board** — `mine` / `open` / `locked`, where `open` is any unassigned non-operator task rather than only `needs_help` ones.
4. **Operator board shows the offers** — interested volunteers listed on the task, sorted above everyone else in the assignment picker, with an Assign button.

## Decisions taken

**Self-claiming is removed entirely, not kept alongside interest.** The hybrid — keep claiming for `needs_help`, add interest for everything else — was considered and rejected. Two mechanisms for "I want this task" means two code paths, two UI states, and a volunteer having to work out why some cards let them take the work and others only let them ask. One rule is easier to explain and easier to demo: *you offer, the organiser assigns.*

The cost is real and worth naming: an operator now has to act before any volunteer-side work moves. On a short-staffed team that's a new click that didn't exist. We're accepting it because the click is where the match score gets used, and because an operator who wants to hand out work fast can still assign directly from their own board without waiting for anyone to offer.

**This reverses a decision recorded in `docs/feature/volunteer-shift-details/PLAN.md`.** That document rejected an express-interest queue for "adding a review surface for a team that is already short-staffed". The reversal is deliberate, and the reasoning that overturned it is that the review surface *already exists* — the operator's assignment dropdown, which they use anyway. Interest doesn't add a queue to review; it pre-populates a decision they were already making, with better information. What was rejected was an approval step on top of claiming. What's being built is a shortlist underneath assigning.

**`needs_help` survives as a highlight, not a gate.** It still marks "please, someone" on the volunteer board and still drives the operator-side AI top-pick suggestion. It just no longer decides who's *allowed* to offer. This keeps the operator's existing signal intact while removing its accidental second job as a permission.

**Registering interest doesn't make a card draggable.** Wanting a task isn't holding one. Only assignment moves a card into `mine`, and only the operator assigns.

**Interest rows survive assignment.** When the operator picks someone, the other offers stay on the task. Un-assigning brings the shortlist straight back rather than making the operator ask again — which is the coordination cost this board exists to remove. The rows are only deleted with the task or the volunteer (`ON DELETE CASCADE`).

**No note field on an offer.** "I'd like this" plus a match score is enough for the operator to choose. A free-text note is another thing to write, moderate, and render, and it recreates the message-thread problem this is meant to remove.

## Open questions

- **Volunteers aren't told when they're assigned.** They'll see it next time they open My Shifts. An announcement or notification on assignment is the obvious follow-up and is deliberately out of scope here — it belongs with the announcements work, not this.
- **Nothing tells the operator that new offers have arrived.** The count only shows if they open the board. Same follow-up as above.
- **Ownership.** Volunteer surface is Yan Yee's; the Kanban/operator surface is Bryan's. This feature straddles the line, same as `volunteer-shift-details` did. Flagged, not resolved silently.
