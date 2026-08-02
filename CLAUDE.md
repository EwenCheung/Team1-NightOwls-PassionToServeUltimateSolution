# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**This is a hackathon project (Code to Give, Morgan Stanley) for the nonprofit Passion to Serve.** Source docs: `docs/hackathon_information/Passion to Serve Events List.pdf` and `docs/hackathon_information/judging_criteria.pdf`.

## What this project is

Passion to Serve runs events for migrant workers in Singapore: distribution of pre-loved items, wellness sessions (yoga/zumba/meditation), and skill-enhancement programmes (computer literacy, language literacy, financial literacy). All coordination today runs through WhatsApp, email, notice boards, Facebook/LinkedIn, and giving.sg, manually cross-referenced by organisers.

We're building a platform for three roles — **Operator (admin)**, **Volunteer**, **Beneficiary** — with AI used specifically to cut administrative load where the nonprofit is actually stuck, not as a feature checklist.

### The nonprofit's own stated pain points
From their events documentation, two problems are named explicitly as unsolved — these are the evidence for why the platform matters, and every feature should trace back to one of them:

1. *"Communication between different events interleave. It's harder to track which event thread has been responded to / handled and which is pending. This is limiting the capacity of the team to hold more events."* — stated as the root bottleneck, not tied to one event type.
2. *"For skill enhancement... there is a need to track dependency in the courses that a benefactor has attended. This is a problem that is yet to be solved."*

### Judging rubric (for feature-priority decisions)
Relevance · Effectiveness & Feasibility · Technical Design & Code Completeness · Creativity & Innovation · Social & Environmental Impact. Only one of five categories is about code quality — the rest ask whether this solves the nonprofit's actual problem and whether they could actually adopt it. When deciding what a feature should do, favor "obviously solves a named pain point" over "technically impressive."

## Product thesis & selling points

**Core thesis:** operations is costly and manpower is limited, but AI and automation can absorb the coordination overhead that currently eats organiser time.

- **Operator — the main AI selling point.** When an event is created, AI breaks it into a divided, trackable body of work (logistics tasks, who's responsible for what) and keeps a live view of what each event still needs. This is the direct answer to pain point #1: every event's open threads live in one place instead of interleaving across inboxes.
- **Beneficiary — the other main AI selling point, and a career-coach framing, not a content library.** The platform plans a personalised route from the beneficiary's own profile and tells them what to learn next. The deliberate design stance: don't just hand beneficiaries a course to sit through — teach them to learn for themselves. AI teacher, AI notes, and speech-to-text are the mechanism for that self-directed learning, not a decoration on top of it. This also answers pain point #2 directly: the platform is the thing that tracks what a beneficiary has completed and what they're eligible for next.
- **Volunteer — deliberately smaller.** The real constraint is that volunteers are scarce, not that volunteer-side software is missing. So AI's job here is narrow: match available volunteers to the roles that need them (interest/skill/language/availability → % match), to get more out of a limited pool — not a large volunteer-facing feature set.

## Roles & features

### Operator (admin)
Post events, manage the project/event/people around them.
- **Kanban-style logistics board** per event — AI-generated to-do list, live view of which parts of an event still need help.
- **People management dashboard/table** — who signed up, who volunteered, assign service hours to volunteers.
- *Optional:* draft email/message with auto-send + resend, "confirm if interested" → follow-up flow; generate an HTML poster/animation; post a volunteer request that notifies matching volunteers.

### Volunteer
People joining for a certificate, school requirement, or personal interest.
- Browse/check volunteer opportunities with an **AI role-match score** (interest, skills, language, availability).
- Manage the projects they've joined — their responsibility, their shift.
- Help manage beneficiary attendance.
- Print a volunteer certificate once they've reached a service-hour threshold.

### Beneficiary
- Sign up for events.
- Set a goal, record what they already know, get a next-step recommendation and a learning route.
- Take courses (can start from LinkedIn-Learning-style or YouTube content) with an **AI teacher** (explains conversationally, changeable language), **AI notes**, and **speech-to-text** input simulating a real teacher interaction.

There is no Partner/Sponsor role in current scope — dropped, it wasn't a pain point the nonprofit named.

## Stack

- **Frontend:** Vue.js
- **Backend:** JavaScript (main API) + Python (AI-related work) — exact frameworks are up to whoever builds each service
- **Auth / DB:** Supabase
- **Hosting:** Netlify

Practical note for whoever wires up Supabase Auth: Operators are NGO staff and can plausibly use a normal login. Volunteers and Beneficiaries are the general public and migrant workers who won't have institutional accounts — all three roles use Supabase email + password. Phone/SMS OTP (e.g. Twilio) was considered for lower-friction beneficiary/volunteer signup but is **not** used for auth, since Twilio requires a paid account for that.

Twilio *is* used in one place: outbound WhatsApp blasts when an operator posts an announcement (`backend/helpers/whatsapp.js`). That runs on the free sandbox, is fire-and-forget, and no-ops entirely when the credentials are absent — so it never becomes a dependency for the app to run. Auth is still Supabase email + password for all three roles.

## Team / ownership

- **Yan Yee** — Volunteer role end to end.
- **Bryan** — Supabase setup/migration, Operator role (project/logistics tracking, people management/admin page).
- **Michelle** — Beneficiary profile, planning, event sign-up.
- **Ewen** — Beneficiary AI teacher + speech-to-text, starting from YouTube video content.
- **Ada** — Beneficiary AI notes + course progression, starting from YouTube video content.

## Current codebase — what's real vs. stale

The repo today is a pre-existing app (originally built as "SMUVents," a student-club event manager) that predates the Passion to Serve pivot. Treat it as a reference for patterns, not as the foundation to extend as-is:

- **Stack mismatch:** current backend is Express 5 + Postgres via Neon (`@neondatabase/serverless`, raw SQL, no ORM) + MongoDB (Mongoose, for form data) + Microsoft-SSO session auth (`express-session` + `connect-pg-simple`). None of that is Supabase — the auth/DB layer is being replaced, not extended.
- **Domain mismatch:** the existing `operators`/`beneficiaries` tables model SMU clubs and students (events, announcements, follows, favourites, ICS calendar import/export), not an NGO's Operator/Volunteer/Beneficiary roles. Reuse the *shape* of patterns (route → controller → model separation, role-scoped route trees) where useful; don't assume the literal schema carries over.
- **Confirmed missing** (checked against `database.sql` and the controllers/routes): no Kanban/task board, no service-hours or certificate tracking, no learning-goal/progress/prerequisite entities, no AI endpoints, no volunteer role-matching. All of this is net-new work, not a gap-fill on existing tables.
- **Frontend patterns worth reusing conceptually:** Vue 3 Composition API (`<script setup>`) throughout, Pinia for shared state, a single `router.beforeEach` guard driving access control via route `meta`, one central `apiClient` fetch wrapper, shadcn-vue components (`new-york` style, `lucide` icons). These survive an auth/backend swap even though the underlying calls will change.

Running the app: `backend/` → `npm install && npm start` (nodemon on `index.js`, needs `backend/.env` copied from `backend/.env.example`); `frontend/` → `npm install && npm run dev` (Vite on port 5173, needs `frontend/.env` copied from `frontend/.env.example`). No test suite exists in either package.

The Supabase Auth + Postgres migration described above is live and working against the `team1` Supabase project — auth and DB calls are not stubs.

## Feature planning workflow

Before building any non-trivial feature, create `docs/feature/<feature-slug>/` with three files — copy `docs/feature/sample_feature/` as the starting template:

- **PLAN.md** — the idea and why it's worth building, then the plan (split into phases if it's big). This is where sequencing/timeline talk belongs — not in this file.
- **SPEC.md** — scope (in/out), data model, API/interface shape, UI states, and — if AI is involved — inputs/outputs, fallback behavior, and what needs human confirmation.
- **IMPLEMENTED.md** — written *after* the feature is built: a plain-language summary of what exists and how it works, for a teammate who wasn't involved. Use a mermaid diagram if the flow crosses roles or services.

When someone asks for planning or discussion on a feature (not just "build X"), do the planning in that feature's `PLAN.md`/`SPEC.md` first — don't jump straight to code.

## Git & PR workflow

Four stages, in order: commit → merge → test → hand back. Testing is not optional polish tacked on at the end — a merge or PR is not *done* until it's been driven through Playwright, whether that merge came from a teammate's PR or was the result of your own feature work.

### Commit messages

**DO NOT** add yourself as a contributor.

Don't commit by default. A commit marks a finished piece of progress — a completed feature, a completed bug fix, a merge — not a running log of every edit made along the way. Don't dump each small fix, tweak, or in-progress step into its own commit; let related changes accumulate and land together as one meaningful commit once that piece of work is actually done. Only commit when the user explicitly asks for one, or a full feature/fix/planned piece of work is complete.

Title format: `type(scope): short description` — e.g. `feat(operator): add AI-generated task board`, `fix(auth): handle expired Supabase session`. Common types: `feat`, `fix`, `refactor`, `docs`, `chore`.

The body is not optional — a bare title is not enough for a team this size to pick up each other's work. Include:
- **Overview** — a summary on what this commit does.
- **Why** — the motivation/rationale: what problem this solves, what pain point or feature spec it traces back to.
- **Thinking** — decisions made, tradeoffs taken, anything deliberately left out or simplified — whatever a teammate would need to safely build on top of this.
- **Details** — the actual list of changes, file by file or area by area.

Same expectation for PR descriptions, not just commit messages. For PR, the overview will be what each commit does.

### Merging branches/PRs

Before merging anything — a teammate's PR, another feature branch, `main` into a feature branch — read its full description and its commits, not just the diff. A diff shows *what* changed; the description is the only place that says *why*. Understand: what problem or pain point is this solving, what's the actual feature/fix being added, and what was this person trying to build. If a PR has no description worth reading, reconstruct the same understanding from its commit messages before touching anything.

Two different kinds of conflict show up when merging, and they need different handling:

- **Mechanical conflicts** — two branches happened to touch the same lines (e.g. both independently applied the same bug fix, both added an import to the same file). Resolve these directly; there's no judgment call, just reconcile the text so both sides' intent survives.
- **Idea conflicts** — two branches solve the *same problem* a different way, or reuse the *same name/field/UI slot* for two different purposes (e.g. two people give `events.category` two incompatible meanings; two people each build a "match score" for the same page using different algorithms). Never resolve these silently by picking one side — that throws away real work and hides a design decision from the person who should be making it. Surface it: describe both sides' intent plainly, propose a resolution (often "give each its own column/slot" rather than forcing one to win), and ask before proceeding.

The goal of a merge is integration, not overwriting — preserve what each side was actually trying to build. When something in a branch is stale or superseded by what it's merging into (e.g. it duplicates work another already-merged branch did better), that's fine to drop, but say so explicitly in the merge commit rather than silently discarding it.

Write the merge commit/PR with the same Overview/Why/Thinking/Details structure as any other commit. For a merge specifically, "Thinking" is where you record: what each side was building, what conflicts (mechanical or idea) came up, how each was resolved, and why.

### Testing a merge or PR or feature creation or code changes

**If user ask you to test or if testing is needed, Before starting a Playwright pass, ask the user which testing mode they want** (unless they already said so this session, or it's a trivial one-page smoke check) — the cost/control tradeoff is real and shouldn't be assumed silently:

1. **Autonomous** — drive Playwright, find bugs, fix them, and keep looping test → fix → retest until everything works as planned. Most thorough, but token-heavy: every fix-and-retest cycle re-runs the browser and re-reads results. Best when the user just wants it working and isn't watching closely.
2. **Guided manual** — describe exactly what to click through and what behavior to expect; the user drives the browser themselves and reports back what broke. Cheapest, keeps a human actually looking at the UI, best when token budget matters or the user wants to see it with their own eyes.
3. **Hybrid** — drive Playwright to find and report bugs, but stop and ask before attempting a fix (or after 1–2 fix attempts that haven't resolved it) rather than looping unattended. Middle ground: still AI-found bugs, no open-ended autonomous loop.

Default to option 1 only if the user explicitly asks for autonomous/"just fix it" behavior; otherwise ask.

Once a merge or PR lands — whether that's several teammates' branches combined into `main`, or your own feature merged in — run it through Playwright before calling it done. A clean build and a passing lint don't prove the result works, they prove it compiles; a merge is exactly where two independently-working pieces most often break each other in a way neither side's own tests would catch. Navigate to the real page, interact with it the way a beneficiary/operator/volunteer would, and check the actual result (and the console for errors), not just that the request didn't 500. Fix whatever the testing pass finds before handing back — a merge that "builds" but hasn't been driven through the actual UI isn't finished.

When there's more than one independent thing to verify — e.g. a merge that touched several roles, or a feature that spans operator/beneficiary/volunteer surfaces — delegate the testing to parallel subagents instead of walking through each area serially. Give each subagent one clearly scoped area to test (one role, one page, one feature), the checklist of what to verify, and enough context to judge pass/fail on its own. Running them in parallel is the actual time-saver: several subagents each drive their own Playwright browser tab at the same time, instead of one agent testing five things back to back.

Two things make this work reliably:

- **Role-gated pages need their own stack per subagent, not just a tab.** This app's dev-auth-bypass (`AUTH_DISABLED=true`, `VITE_AUTH_ROLE=...`) fixes a role for the whole life of one running frontend process — one Vite dev server can't serve "logged in as operator" and "logged in as volunteer" at once. To test multiple roles in parallel, start a separate backend+frontend port pair per role (they can all point at the same database) and give each subagent its own pair.
- **The Playwright browser session is shared across concurrent tool calls.** If two subagents drive the same browser without coordinating, they'll steal each other's active tab mid-test. Have each subagent's first action be opening its own tab (`browser_tabs`, action `new`, with its own URL) and keep using that same tab for everything after — never switching to another tab.

## Conventions

- New Vue components use `<script setup>` (Composition API).
- AI-generated content (tasks, recommendations, drafted messages) must be visibly labeled as AI-generated in the UI and never auto-executes anything irreversible (send, publish, cancel, delete) without explicit human confirmation.
- Use Supabase Row Level Security for role-based data access once the migration lands, rather than re-implementing access checks in application code.
