# Warmth & Polish — end-to-end review

A read-through of every user-facing surface (public site, beneficiary, volunteer, operator)
looking at **how the words make people feel**, and at **UI/design consistency**.
Nothing here is implemented yet. This file is the shortlist and the "how".

Scope of the read: `frontend/src/pages/**`, `frontend/src/components/**`, `input.css`,
`i18n/messages.js`.

---

## What is already good (don't rewrite these)

Worth saying first, because a lot of the codebase is genuinely strong and the fixes below
should be *additive*, not a redesign:

- **The design system is real and well-reasoned.** `input.css` has proper tokens, documented
  WCAG contrast ratios, a `prefers-reduced-motion` block, one global `:focus-visible`
  treatment. `ps-btn` / `ps-card` / `ps-input` / `ps-eyebrow` / `ps-display` is a complete kit.
- **`StateBlock`** is exactly the right idea — one component for empty/loading/error/success so
  an empty screen never looks like a broken one.
- **`PageHero`** gives every page an editorial identity cheaply.
- **The public site copy is the warmest thing in the app.** `PublicFooter.vue` ("Want to be at
  the next one? … there's a place for you"), `PublicEventDetail.vue` ("How would you like to
  take part?"), the login page's "Search. Save. Show up." — this is the tone the *rest* of the
  app should be matched to. The problem is not that the team can't write warm copy; it's that
  the warm copy stops at the login door.
- **`CourseDetail.vue`** already made the right call on touch (its comment: *"Always rendered,
  never hover-gated: this is a phone-first audience and touch devices have no hover state"*).
  That rule just wasn't applied everywhere — see P1 below.

---

## Ranked findings

Ranked by (impact on how someone feels) × (cheapness to fix). P0 = do these.

---

### P0-1 — The volunteer role has no emotional payoff anywhere

**What.** Beneficiaries get confetti (`CbdEffects`) when they register for an event
(`Beneficiary/Home.vue:188`, `Beneficiary/Profile.vue:378`). Volunteers get **nothing** —
signing up for a shift silently flips a badge to "Pending". Operators get nothing.
`CbdEffects` is used in exactly 2 files, both beneficiary.

Worse, volunteer sign-up failure uses a **native `alert()`**
(`Volunteer/OpportunityBrowser.vue:179` and `:193`) — a grey OS dialog in the middle of a
carefully designed app — even though `useToast` already exists and is used in 20 other files.

**Why it matters.** The judging rubric is 4/5 about whether people would actually adopt this.
Volunteers are the scarcest resource the NGO has (per CLAUDE.md: *"the real constraint is that
volunteers are scarce"*). The one moment a volunteer says yes is the one moment we have to make
them feel good about it, and right now it's the flattest interaction in the product.

**How.**
1. Swap both `alert()` calls for `useToast`'s `showError` — 2-line change, removes the ugliest
   thing in the app.
2. On successful `signUp()`, fire `showSuccess("You're in — {org} will confirm your spot")`
   plus the existing `CbdEffects` confetti. The component already exists; it takes a `cbd` prop
   and emits `complete`.
3. On **withdraw**, add a one-line confirm (currently instant and irreversible-feeling), and a
   non-guilt-trip toast: `"No problem — the spot is open again"`. Never scold someone for
   withdrawing; they may come back.

---

### P0-2 — First-run onboarding is the coldest and least on-brand screen in the app

**What.** `components/Modal/Onboarding.vue` is the **first thing a new beneficiary ever sees**,
and it is the one screen that ignores the design system entirely: `rounded` instead of
`ps-card`, `bg-brand … py-2 px-6 rounded` instead of `ps-btn-primary`, hand-rolled
`border border-line/20` inputs instead of `ps-input`. It looks like a different product.

The copy is worse than the styling:
- `:21` — *"This information helps operators validate your attendance for events."*
  "Operators" is internal jargon the user never sees anywhere else in the app (the Header calls
  them nothing, the footer calls them "Organisers"). "Validate your attendance" reads like a
  compliance form. For a migrant worker being asked for a **phone number**, this is exactly the
  wrong register.
- `:8` — "Welcome!" with no name, even though `displayName` is already destructured on `:211`.
- `:139` — "Welcome aboard! Start exploring events and make the most of your experience." —
  generic SaaS filler; says nothing about what they just told us.
- `:311` — "Enter a valid phone number" — a rejection, not a help.

And it is **100% untranslated**, which is the single biggest gap (see P0-3).

**How.**
1. Restyle with the existing kit — `ps-card`, `ps-input`, `ps-label`, `ps-btn ps-btn-primary` /
   `ps-btn-ghost`. This is find-and-replace, no new CSS.
2. Rewrite the four strings, in the app's own established voice:
   - `Welcome, {firstName}!` / *"Let's set you up. Three quick questions — about a minute."*
   - Phone step: *"So we can let you know if an event changes. We never share it."* (says the
     benefit **to them**, and pre-empts the privacy worry)
   - Final step: reflect what they said back — *"You're all set. We'll start you with
     {trackLabel} — your first lesson is waiting."*
   - Validation: *"That doesn't look like a phone number yet — try 8 digits."*
3. Add a **Skip for now** on the goals step. Right now `validatePage4()` hard-blocks anyone who
   can't articulate a learning goal in English — which is precisely the person this platform is
   for.

---

### P0-3 — We promise six languages and deliver them on ~8 pages

**What.** `i18n/messages.js` covers 6 locales, and the file header honestly documents the scope
decision: beneficiary pages only, because *"beneficiaries are migrant workers for whom English
may be a barrier."* That reasoning is right. But the execution has three holes:

1. **The landing page FAQ claims otherwise.** `Login.vue:1041`: *"Yes. Use the language selector
   at the top of the page to switch between English, Tamil, Bengali, Mandarin, Bahasa Indonesia
   and Burmese."* The landing page itself, the FAQ that sentence sits in, and all three
   login/register modals are hardcoded English. We make the promise on the one page where we
   don't keep it.
2. **The two highest-barrier screens are untranslated**: the register modal and the Onboarding
   wizard. Someone has to get *through* English to reach the Tamil.
3. **Even "translated" beneficiary pages leak.** `Beneficiary/Home.vue` uses `$t` for exactly
   two strings (`nav.home`, `home.continueLearning`). The page title "What's on near you", the
   lede, "Showing 3 of 12", "No events match your filters", and the whole photo-prompt card are
   hardcoded English.

**Why it matters.** This is the #1 *relevance* claim of the whole project. A judge who switches
the language selector to தமிழ் on the home page and sees an English hero will notice.

**How.** In cost order:
1. Translate the **Onboarding wizard + the two login modals** first (~40 strings). Highest
   barrier-removal per string in the entire app.
2. Finish `Beneficiary/Home.vue` (~8 strings) so the flagship page is fully translated.
3. Either soften the FAQ answer to what's true (*"Course notes, lessons and your event pages are
   available in six languages"*) or translate the FAQ block. Soften is 1 line and honest.
4. Non-goal, explicitly: don't translate operator/volunteer. The existing scope note is correct.

---

### P1-1 — The AI match explanation is invisible on a phone

**What.** `Volunteer/OpportunityBrowser.vue:77` renders the *"AI · Why this matches you"*
tooltip as `hidden … group-hover:block`. Touch devices have no hover. On a phone, a volunteer
sees **"38% match"** with no explanation at all — a bare number that reads as a judgement.

Same pattern in `Volunteer/HoursCertificates.vue:184` (badge descriptions, `opacity-0
group-hover/badge:opacity-100`) and `Beneficiary/Achievements.vue:88` (`title=` attribute, also
hover-only).

`CourseDetail.vue:163` already documents the correct rule for this codebase. It just wasn't
applied here.

**Why it matters.** The AI match score is one of the three headline AI features. Showing the
number without the reason is worse than showing neither — an unexplained "38%" is discouraging,
and the explanation is the whole point.

**How.** Make the reason a tap-to-expand line under the badge (a `<details>` or a `v-if` toggle),
always reachable. While you're in there: **stop showing raw low percentages**. Band them —
`Great fit` (≥75) / `Good fit` (≥45) / `Open to all` (<45) — with the % as secondary text.
"Open to all" invites; "22% match" repels, and the event still needs a body.

---

### P1-2 — Empty states are dead ends instead of invitations

**What.** `StateBlock` exists and is good, but several pages never route through it, and its
default kicker is *"Nothing here yet"* — accurate, but it's the tone of a filing cabinet.

The zero-state a **brand-new volunteer** sees on their certificates page
(`Volunteer/HoursCertificates.vue`) is: `0` Total Hours · `0` Completed Shifts · `—` Attendance
Rate · greyed-out download buttons · *"No badges loaded yet."* (`:127`) · *"No sessions yet."*
(`:263`). That is four flavours of zero and one string that reads like a loading bug.

Others:
- `Volunteer/MyShifts.vue:19` — bare `<div>` text, bypasses `StateBlock` entirely.
- `Volunteer/MyShifts.vue:71` — "No tasks yet"
- `Kanban/KanbanBoard.vue:73` — "No tasks"
- `Operator/Announcements.vue:36` — bare `<p>`, bypasses `StateBlock`.

**How.** Every empty state answers three things: *what this is for*, *why it's empty*, *the one
button that fixes it*. `StateBlock` already has a slot for that button; use it.

| Where | Now | Proposed |
|---|---|---|
| Volunteer certificates, 0 hrs | "No sessions yet." | **"Your first shift is the hardest to find."** — *Pick up one shift and your hours, badges and certificate all start here.* → `Find a shift` |
| `MyShifts` empty | "No upcoming shifts." | **"Nothing on your calendar yet."** — *There are {n} events looking for help this month.* → `See what needs help` |
| "No badges loaded yet." | — | Never ship this string. It reads as a bug. Show the locked badge wall with progress bars (the component already supports `badge.progress`) so the shape of the reward is visible from day one. |
| Kanban column empty | "No tasks" | "Nothing here — drag a task across" |

Also: change `StateBlock`'s `empty` kicker from `Nothing here yet` to `Nothing here — yet`
(one character, and the promise flips from closed to open).

---

### P1-3 — Event cards state a fraction where they could state momentum

**What.** `EventCard.vue:125` renders `{{ numSignups }} / {{ maxSignups }}` next to a people
icon. "18 / 30". Every card in the app, for every role. No social proof, no scarcity, no
encouragement — and the two numbers most likely to make someone act are both already loaded.

The hover overlay (`:72`) says *"Click for more details"*.

**How.** Same data, different sentence:
- `18 going · 12 spots left`
- When `< 20%` remain: a lime `Filling up — 4 spots left` chip.
- When `numSignups === 0`: **never** show "0 going" (that's an anti-invitation). Show
  `Be the first to sign up` instead.
- When it starts within 48h: a `Tomorrow` / `This weekend` chip. Urgency without a countdown.
- Hover overlay: `See what's happening →`

This is ~15 lines in one component and it lands on every event surface in the product at once —
the best warmth-per-line ratio on this list.

---

### P2-1 — Design-system drift: 11 files bypass the button/card kit

**What.** `grep` for hand-rolled `rounded-lg` + `bg-brand` buttons finds:
`Onboarding.vue`, `HoursCertificates.vue`, `CourseDetail.vue`, `MyNotes.vue`,
`EventCalendar.vue`, `CustomiseForm.vue`, `TaskDetailModal.vue`, `VolunteerTable.vue`,
`Operator/Calendar.vue`, `PwaInstallPrompt.vue`.

The most visible instance is `Operator/Dashboard.vue`, where two buttons sit **side by side**:
`:56` uses `ps-btn ps-btn-primary`, and `:67` right next to it is a hand-rolled
`w-full py-4 rounded-full bg-white … border-2 border-brand`. Same row, two different button
languages, no reason.

`Volunteer/HoursCertificates.vue` is the worst offender overall — the whole page (buttons,
badge cards, voucher cards, pagination) is raw Tailwind while the rest of the volunteer section
is `ps-card` / `ps-btn`. The volunteer's reward page looks cheaper than their shift list.

**How.** Mechanical: replace with `ps-btn ps-btn-primary` / `ps-btn-ghost` / `ps-card`. The kit
already covers every case found. Prioritise `Dashboard.vue` (visible A/B in one row) and
`HoursCertificates.vue` (whole page).

---

### P2-2 — Stale SMUVents vocabulary is still on screen

**What.**
- `Operator/Dashboard.vue:308` — a profile field labelled **`CBD`**. That is SMUVents club
  jargon; it means nothing to a Passion to Serve organiser, and it's rendered in their profile
  card.
- `frontend/src/assets/SMUVents.png` still ships in the bundle.
- `Beneficiary/Profile.vue` / `Home.vue` comments still call the celebration "CBD Confetti".
- Brand name is inconsistent: **14 occurrences of "Passion To Serve"** vs **18 of "Passion to
  Serve"**, sometimes on the same page (`Login.vue` hero says "Passion To Serve", `Header.vue:19`
  says "Passion to Serve").
- Role words drift: the same person is a "Member" (login button, `Header.vue:360` roleLabel),
  a "Beneficiary" (code + docs), and a "Participant" (`PublicEventDetail.vue:55`
  "Join as participant"). "Organiser" (footer) vs "Operator" (`PageHero` eyebrow, roleLabel)
  vs "Staff" (login modal title) for the third role.

**How.**
1. Pick one public label per role and enforce it. Recommendation: **Member** (never
   "beneficiary" in the UI — it's a word that describes people as recipients), **Volunteer**,
   **Organiser** (warmer than "Operator", and it's what the footer already says). Keep the code
   identifiers as-is; this is a display-string change only.
2. Pick **"Passion to Serve"** (matches the logo lockup in `Header.vue`) and sweep.
3. Rename the `CBD` operator field to `Focus area`, or drop it.
4. Delete `SMUVents.png`.

---

### P2-3 — Dead ends where an invitation is cheap

- **"Fully booked" / "Participant places full"** (`OpportunityBrowser.vue:117`,
  `PublicEventDetail.vue:55`) — a hard stop. Add `Tell me if a place opens up` (even if v1 just
  records intent in a table and shows a toast; the *offer* is most of the value, and it gives
  operators demand data they've never had).
- **Login modal, register tab** — asks for name/email/password with zero framing. One line above
  it costs nothing: *"Free, takes 30 seconds. You'll get event reminders and can save the ones
  you like."*
- **Volunteer profile** (`Portal.vue`) — the lede explains why we want their skills, which is
  good, but there's no progress signal. A `Your profile is 60% complete — add languages to see
  better matches` bar turns a chore into a game, and it directly improves match quality.

---

### P3 — Small interactive touches that add delight without weight

Deliberately excluding anything heavy (no WebGL, no scroll-jacking, no new deps). The landing
page comment already establishes this taste: *"it was a per-frame GPU scene carrying no
information."* Agreed — everything below is CSS or one existing component.

1. **Reuse `CbdEffects` on the volunteer + operator sides.** Volunteer hits an hours milestone;
   operator publishes their first event. Zero new code, three new call sites.
2. **Count-up numbers on stat tiles.** `components/ui/number-ticker/NumberTicker.vue` already
   exists and is currently unused on the volunteer certificates page and the operator dashboard.
   `0 → 24` animating on load makes a static number feel earned.
3. **Progress rings instead of bars** for track completion (`Achievements.vue`). Pure CSS
   `conic-gradient`. A ring reads as "how close am I", a bar reads as "loading".
4. **Streak flame that reacts.** `HoursCertificates.vue:111` renders a static 🔥. A 2-second CSS
   `scale`/`hue-rotate` loop on it (respecting the existing `prefers-reduced-motion` block) makes
   the streak feel alive for ~6 lines of CSS.
5. **Badge unlock reveal.** The `.ps-badge` hover scale already exists in `input.css`. Add a
   one-shot `scale(0.6) → 1.08 → 1` keyframe on first render of a newly-earned badge.
6. **Stagger the event card grid.** `Home.vue` already wraps cards in `TransitionGroup`. Add
   `transition-delay: calc(var(--i) * 40ms)` — the grid assembles instead of appearing.

---

## Suggested sequencing

Roughly a day of work, front-loaded on the things that change how people feel.

**Phase 1 — the flat spots** (highest impact, ~2h)
`alert()` → toast · volunteer sign-up celebration + withdraw confirm · Onboarding restyle +
copy rewrite · EventCard "18 going · 12 spots left".

**Phase 2 — keep the language promise** (~2h)
Translate Onboarding + login modals · finish `Beneficiary/Home.vue` · soften or translate the
FAQ answer.

**Phase 3 — consistency sweep** (~2h)
Match reason tappable on mobile + banded score labels · empty-state rewrites through
`StateBlock` · design-system drift in `Dashboard.vue` + `HoursCertificates.vue` · vocabulary and
brand-casing sweep.

**Phase 4 — delight** (~1h, cut first if time runs short)
Everything under P3.

---

## Explicitly not proposed

- No redesign. The visual language is good; these are corrections *toward* it, not away.
- No new dependencies. Every item above uses something already in the repo.
- No translation of operator/volunteer surfaces — the existing scope note in `messages.js` is
  correct and should stay.
- No gamification beyond what already exists (badges, streaks, vouchers are already built).
  Adding points/leaderboards to a nonprofit serving migrant workers would be tone-deaf.
