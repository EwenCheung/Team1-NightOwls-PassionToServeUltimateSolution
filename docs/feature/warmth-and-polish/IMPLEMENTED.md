# Warmth & Polish — what was built

Companion to `PLAN.md`, which holds the review this came from. Every finding in
that file was acted on. This describes what a teammate will actually see.

Nothing here changed a data model, an API contract, or a permission. It is copy,
CSS, i18n coverage, and three small pieces of client-side state. No new
dependencies.

---

## 1. The volunteer role now has feedback and a payoff

Previously: signing up for a shift silently flipped a status badge, and a failure
raised a native `alert()`.

- `Volunteer/OpportunityBrowser.vue` — both `alert()` calls replaced with the
  `useToast()` composable already used in 20 other files. Sign-up fires a success
  toast **and** the existing `CbdEffects` confetti (the component beneficiaries
  already got on event registration; it was used in only 2 files, both
  beneficiary).
- Withdrawing now asks for confirmation first, and the toast is deliberately
  neutral — *"No problem — the spot is open again"*. Someone who withdraws today
  may come back next month; the copy must not punish them.
- `Operator/Dashboard.vue` — creating an event fires the same confetti plus a
  toast. Operators previously had no acknowledgement of anything.

## 2. Match scores are banded, and readable on a phone

The AI match explanation was rendered `hidden … group-hover:block`. Touch devices
have no hover, so on the app's primary device a volunteer saw a bare percentage
and never the reason for it.

- The badge is now a `<button>` that toggles an always-reachable explanation
  panel. One card open at a time.
- Raw percentages are banded: **Great fit** (≥75) / **Good fit** (≥45) /
  **Open to all** (<45), with the number kept as secondary text. An unexplained
  "22% match" reads as a rejection, and that event still needs a body.
- Same hover-only bug fixed on the volunteer badge wall
  (`Volunteer/HoursCertificates.vue`) — descriptions are plain text now.

`CourseDetail.vue` already documented this rule for the codebase
(*"this is a phone-first audience and touch devices have no hover state"*); it
simply hadn't been applied elsewhere.

## 3. Counts read as momentum, not as fractions

`EventCard.vue` showed `{{ numSignups }} / {{ maxSignups }}` on every event
surface. Same two numbers, said differently:

| Situation | Before | After |
|---|---|---|
| Normal | `18 / 30` | `18 going · 12 spots left` |
| Nobody yet | `0 / 30` | `Be the first to sign up` |
| Nearly full | `27 / 30` | `Filling up — 3 spots left` |
| Full | `30 / 30` | `Full · 30 going` |

Plus a `Today` / `Tomorrow` / `This week` chip inside 7 days, and the registered
badge now says **You're going** rather than *Registered*. The operator view keeps
the raw fraction — for them it is a capacity readout, which is the right thing.

The volunteer opportunity list got the equivalent treatment.

## 4. Onboarding is no longer the coldest screen in the app

`components/Modal/Onboarding.vue` was the first thing a new member ever saw and
the one screen that ignored the design system entirely.

- Rebuilt on `ps-card` / `ps-input` / `ps-label` / `ps-btn`. No new CSS.
- Greets people by first name (`displayName` was already in scope, unused).
- The phone step said *"This information helps operators validate your attendance
  for events."* — compliance-form register, plus "operators", a word the user
  never sees anywhere else. It now says why it helps **them**, and pre-empts the
  privacy question: *"So we can reach you if an event time or place changes. We
  never share your details with anyone else."*
- Validation tells you what a good answer looks like instead of just rejecting.
- **The learning goal is no longer a hard gate.** It blocked anyone who couldn't
  articulate a goal in English — precisely the person this platform is for.
  There's a "skip this" affordance and no validation.
- The final step reflects the chosen track back rather than "make the most of
  your experience".

## 5. The six-language promise is now kept where it matters

`i18n/messages.js` already covered 6 locales, and its scope note (beneficiary
pages only, because operators/volunteers are staff and local volunteers) is
correct and unchanged. Three holes were closed:

- **New `auth` and `onboarding` namespaces** — the login/register modals and the
  first-run wizard, which sit *before* anyone has a role. Someone who doesn't read
  English previously had to get through those screens in English to reach the
  translated app; the barrier was on the far side of the thing meant to remove it.
- **New `homePage` namespace** — `Beneficiary/Home.vue` used `$t` for exactly two
  strings. Its hero, lede, pagination line, empty state and photo prompt were all
  hardcoded English on the flagship translated page.
- **The FAQ claim was narrowed to the truth.** It promised the language selector
  covered the site; it now says what actually happens, and states plainly that
  volunteer and organiser screens are English only.

194 namespaced keys, all present in all six locales (en/ta/bn/zh/id/my) — checked
programmatically, not by eye.

## 6. Empty states invite instead of reporting absence

Every one now answers: what this is for, why it's empty, and the one button that
fixes it (`StateBlock` already had a slot for that button; it was mostly unused).

- Volunteer certificates at zero hours showed `0` · `0` · `—` and *"No badges
  loaded yet"* — four flavours of nothing, one of which reads as a bug. It is now
  a single card: *"Your first shift is the hardest to find"* → **Find a shift**.
- `MyShifts` and `Operator/Announcements` were bare `<p>` tags bypassing
  `StateBlock`; both routed through it.
- `Beneficiary/Home.vue`'s empty state gained a working **Clear filters** button.
- `StateBlock`'s default kicker: `Nothing here yet` → `Nothing here — yet`.

## 7. Design-system drift and stale vocabulary

- `Volunteer/HoursCertificates.vue` — the whole page was raw Tailwind while the
  rest of the volunteer section used the kit. Buttons, badge cards, voucher cards
  and pagination all moved to `ps-btn` / `ps-card`.
- `Operator/Dashboard.vue` — "New Event" and "New Announcement" sat side by side
  in two different button languages. Now one.
- **`CBD`** — a field labelled with SMUVents club jargon on an NGO organiser's
  profile → `Focus area`. `SMUVents.png` deleted.
- **Brand casing** — 14 occurrences of "Passion To Serve" normalised to
  "Passion to Serve" (matches the logo lockup in `Header.vue`).
- **Role words** — the third role was "Operator" / "Organiser" / "Staff" depending
  on where you looked. Public label is now **Organiser** throughout (page heroes,
  account menu, login door, FAQ tab). Code identifiers unchanged.
- **Raw role identifiers were leaking into user-facing errors.**
  `PublicEventDetail.vue` printed `You're signed in as a ${user.value.role}` —
  i.e. the literal string `beneficiary`. Mapped to display labels.

## 8. Dead ends given an exit

- A full volunteer event offers **"Tell me if a place opens"**.
  `ponytail:` there is no waitlist table yet, so intent is held in `localStorage`
  and nothing actually notifies — the marker comment names the upgrade path. The
  offer is most of the value, and it gives organisers demand data they've never
  had for an over-subscribed event.
- A fully-booked public event links back to the browse list rather than stopping.
- The register tab on all three login modals gained one line of framing — an
  unexplained three-field form asks for trust it hasn't earned.
- `Volunteer/Portal.vue` gained a **profile completeness meter** naming the single
  most useful missing field. Filling a profile was a chore with an invisible
  payoff; the payoff is better matches, so the meter says so.

## 9. Delight, without weight

No WebGL, no scroll-jacking, no new dependencies — the landing page's own comment
(*"a per-frame GPU scene carrying no information"*) sets that taste.

- Four new CSS animations in `input.css`: `ps-flicker` (the streak flame breathes),
  `ps-pop-in` (a newly-won badge lands with an overshoot), `ps-rise` + `ps-stagger`
  (grids assemble instead of appearing). All covered by the existing
  `prefers-reduced-motion` block — no extra work needed.
- `NumberTicker` (already in the repo, unused) now counts up the volunteer stat
  tiles.
- Track progress in `Achievements.vue` moved from bars to **conic-gradient rings**.
  A ring reads as "how close am I"; a bar reads as "loading".

---

## Verification

- `npm run build` clean (two pre-existing chunk-size/dynamic-import warnings,
  unrelated).
- 23 existing unit tests pass.
- i18n key coverage checked programmatically across all six locales.
- Driven through Playwright across four surfaces in parallel — public/logged-out,
  beneficiary, volunteer, operator — each on its own backend+frontend port pair,
  per the dev-auth-bypass constraint in `CLAUDE.md`.
