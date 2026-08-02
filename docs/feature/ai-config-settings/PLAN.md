# AI Configuration Settings — Plan

## Idea

Eleven AI call sites ship in this platform today, across three roles and two services:

| Where | What | Role |
| --- | --- | --- |
| `backend/utils/generateTasks.js` | Kanban task generation | Operator |
| `backend/controllers/operator/events.controller.js` ×3 | rewrite description, autofill fields, suggest form questions | Operator |
| `backend/controllers/operator/announcements.controller.js` ×2 | rewrite, autofill | Operator |
| `backend/utils/matchBlurb.js`, `controllers/volunteer/match.controller.js`, `controllers/volunteer/profile.controller.js` | match blurb, match scoring, profile parsing | Volunteer |
| `backend/helpers/aiNotes.js`, `backend/helpers/aiQuiz.js` | study notes, comprehension quiz | Beneficiary |
| `ai_teacher_service/chat.py` | AI teacher | Beneficiary |

Every one of them hardcodes its persona, its tone, and its knowledge of who Passion to Serve is. The exact string
`"(Passion to Serve, running events for migrant workers in Singapore)"` appears in **five separate prompts**, and a
paraphrase of *"many readers are not fluent English speakers, so write in simple, warm language"* appears in **three**.
`gpt-4o-mini` is hardcoded in **five different files** plus an env var in the Python service.

The consequence is that the nonprofit cannot change how their own AI speaks without a developer, a code edit and a
deploy. For a platform whose pitch is *"AI absorbs your coordination overhead"*, the organisation not owning the AI's
voice is a real adoption gap — the judging rubric asks whether they could actually adopt this, and today the honest
answer for anything AI-shaped is "only if one of us is still around to edit prompts."

### What it traces back to

The root `CLAUDE.md` product thesis says operations is costly and manpower limited, and AI should absorb the
coordination overhead. It also requires that AI-generated content be visibly labelled and never auto-execute anything
irreversible. Both survive here unchanged — this feature does not add a new AI capability, it makes the eleven that
already exist controllable by the people who have to live with their output.

This is closing an adoption gap rather than adding scope.

## The structural insight the design rests on

Every prompt in this codebase is three layers stacked, and they have very different safety properties:

1. **Contract** — `Respond with ONLY a JSON array [{"title","role","description"}]`. Machine-readable. Editing it
   breaks parsing and the feature returns 502.
2. **Domain context** — the event playbooks, the video transcript, the volunteer's skills. Injected from data.
3. **Voice** — *"You are a friendly, patient AI teacher"*, the tone, the reading level.

Only layer 3 is safe for a non-technical user to edit, and layer 3 is exactly what people mean when they say "configure
how the AI talks". So: **settings compose the persona, they never replace the prompt.**

## Decisions taken

**Structured controls, not editable prompt text.** The obvious design is a textarea per feature containing the real
system prompt. It was rejected for three reasons, in order of cost:

- *Silent degradation.* These prompts interpolate data (`${title}`, `${playbook.reference}`, the transcript). Free-text
  editing implies placeholders, and deleting one doesn't raise an error — the model just receives less context and
  quietly produces worse output. Nobody finds out. A tone dropdown cannot fail that way.
- *Output contracts.* `generateTasks.js` demands a specific JSON array; `aiNotes.js` and `aiQuiz.js` both pin
  `"You return only valid JSON, no markdown fences"`. Editing those away breaks the feature outright.
- *It wouldn't get used.* The user is NGO staff, not a prompt engineer. A textarea pre-filled with a 40-line prompt
  reads as developer territory and gets left alone permanently.

**Prompts stay hardcoded — as defaults, not as the only option.** Every setting is a nullable override on top of a
working hardcoded default. Nothing about the current behaviour changes until somebody deliberately changes it. This is
the reconciliation of "hardcode it" and "make it configurable": both are true of different layers.

**A database table rather than a config file.** This was argued properly, because a file is the better *engineering*
choice and it is worth recording why it lost.

A `backend/config/aiPrompts.js` would need no schema, no migration, no API and no UI — perhaps a tenth of the work. It
would get change history from git (`git blame` beats any `updated_by` column), code review on every prompt change
(arguably correct, since one bad edit affects all AI output), and no cache, no staleness across Netlify instances, no
database call in the AI hot path. For a five-person team where every change goes through a developer, a file wins.

It loses on exactly one requirement, and the requirement is decisive: a file is editable only by someone who can clone
the repo, edit JavaScript, commit and deploy. **Passion to Serve has none of those things once the hackathon ends.**
The moment the intended editor is nonprofit staff rather than one of us, a file is unreachable and the feature does not
exist for them. That is a *Effectiveness & Feasibility* problem in rubric terms — "yes, but message a developer
whenever you want the AI to sound different" is not adoption.

Crucially this is not either/or: **the prompts are not moving into the database.** All eleven stay hardcoded in the
backend, versioned and reviewed. The table holds only the nullable override layer on top. Drop the table and
everything still runs on defaults.

Accepted costs, recorded honestly: no `git blame` on settings changes (`updated_by`/`updated_at` is weaker); no review
step on a change that affects all AI output at once — which is precisely why the Phase 2 preview pane is not optional;
and the residual risk that the NGO never opens the tab, in which case a file would have been cheaper.

**One table, not two.** An earlier draft had `ai_settings` (global) plus `ai_feature_settings` (per-feature
`enabled`/`extra_instructions`/`model`). The second table was dropped from Phase 1: nothing in Phase 1 reads it, and
making the house-rules field **global instead of per-feature** removed the only reason Phase 1 needed it. Per-feature
overrides return in Phase 4 if they turn out to be wanted, at which point the registry below comes with them.

**A hardcoded feature registry, not a dynamic one.** There are eleven known AI features. A registry that features
self-register into would be pure overhead. `AI_FEATURES` is a constant array in `backend/helpers/aiSettings.js`; the
settings UI loops over it. Phase 1 uses it only to decide which features are beneficiary-facing (see reading level
below) — it becomes load-bearing in Phase 4.

**Global singleton, not per-operator.** The decisive argument is structural rather than philosophical: **six of the
eleven call sites have no operator in scope at all** — notes, quiz, teacher, match blurb, match scoring and profile
parsing are triggered by beneficiaries and volunteers. Per-operator settings would need a global fallback anyway, so
both would have to be built. Separately, the AI's voice is the organisation's voice — two staff members should not
produce differently-toned announcements. Accountability comes from stamping `updated_by`/`updated_at` and surfacing
*"last changed by X"* in the tab, not from partitioning the row.

**No `default_language` setting.** Considered and rejected. Language is already handled per-user, three layers deep:
`useAiTeacherChat.js` binds it to `useI18n().locale` as a Ref read fresh on every send, `aiNotes.js` takes a `lang` and
writes in it, and `course_notes_translations` stores per-language copies against a curated list in
`backend/helpers/languages.js`. A global default would be a fourth source of truth fighting three working ones, and it
could not serve a Bengali reader and a Tamil reader simultaneously.

The general test this produced, worth applying to any future field: **is this a property of the organisation, or of the
person reading?** Org-level belongs in settings; person-level belongs on their profile or in the request.

**Reading level is org-wide but beneficiary-scoped.** Applying that test, reading level is arguably a reader property —
but there is no per-beneficiary English level in the schema, and the NGO wants one consistent register for beneficiary
content. It survives as an organisation-wide floor that only beneficiary-facing features consume. Internal output
(task boards, autofilled form fields) is not simplified, because staff are not the constrained readers.

**The contract is always appended last.** Operator free text lands before it, so later-instruction-wins means house
rules cannot clobber the JSON requirement. This is what makes the free-text escape hatch safe enough to expose at all.

## What Passion to Serve can actually edit

Four fields, one screen:

| Field | Control | Effect |
| --- | --- | --- |
| `org_context` | textarea, pre-filled | Replaces the org description copy-pasted into five prompts. Feeds every AI call site |
| `house_rules` | textarea, empty | *"Always mention if an event is free."* *"Never promise transport is provided."* Things we would never guess |
| `tone` | warm / neutral / formal | One sentence swapped into every prompt |
| `beneficiary_reading_level` | simple / standard | Adds or removes the "not fluent English, short sentences, no idioms" instruction |

Reading level applies **only to beneficiary-facing output** — event descriptions, sign-up form questions, announcement
rewrites. Staff-facing output (the task board, autofilled form fields) is never simplified, because staff are not the
constrained readers and a simplified Kanban board is simply a worse board.

`org_context` ships pre-filled and `house_rules` ships empty, deliberately: the first should read as "edit this", the
second as "add your own" rather than as a field already containing our guesses.

## Plan

**Phase 1 — schema, helper, operator prompts.** A single `ai_settings` table, a `composePrompt` helper with a short
cache, and the six operator call sites switched over — which means *removing* the hardcoded org/tone sentences from
those prompts, not prepending to them. Includes a GET/PUT API so Phase 2 is pure UI. Independently shippable.

**Phase 2 — the settings tab.** Controls on the left, live preview on the right. Four things decide whether a
non-technical user actually uses it:

- `org_context` ships **pre-filled** with a real Passion to Serve description. A blank textarea gets skipped; a
  populated one gets edited.
- `house_rules` is labelled exactly that, with a worked placeholder (*"e.g. Always mention that halal food is
  available"*). Nobody at an NGO knows what a system prompt is; everybody knows what a house rule is. The naming is the
  feature — it is the same text box either way, but one of them gets used.
- Preview is the primary interaction, not a button in the corner.
- The assembled prompt is visible but behind a collapsed *"See exactly what the AI is told"* disclosure — full
  transparency for whoever wants it, invisible to whoever doesn't.

**Phase 3 — AI teacher course skills. Built.** Per-course `teaching_persona` and `teaching_notes`, edited on a second
tab of the AI settings screen, injected into the AI teacher.

The cross-service problem turned out to be cheap: `backend/controllers/beneficiary/ai-teacher.controller.js` was a
**pure proxy** forwarding `req.body` untouched, so Node was already the single point every chat request passes through.
It does the lookup and hands the result to Python as plain optional fields; the Python service still has no database
connection and stays a pure function of its request. All the new fields default to `None`, so the service can deploy
independently of the Node side and behaves exactly as before without them.

**The profile is stored on the track, and courses inherit it.** The first version of this stored it per course, seeded
per track — which looks equivalent and isn't. It failed the question "what happens when staff add a sixth computer
lesson?": the new course would arrive with `NULL` notes and silently fall back to the generic teacher, even though the
platform already knew exactly how that subject should be taught, and staff would have to re-enter the same coaching for
every new lesson forever. A `course_tracks` table now holds the default and a course-level value is an *override* for
the rare lesson that breaks the pattern; clearing it returns the lesson to inheriting. `label` lives there too, so a new
track gets a readable name without a frontend change.

That reframing also simplified the screen — five subject cards instead of fifteen course accordions, with per-lesson
overrides folded away, because putting them at the same level would imply they are meant to be filled in.

Verified against live data twice over. Asking the same question ("explain this simply") on a computer-literacy and a
financial-literacy course, the teacher defined "double click" and compared a folder to a paper folder on one, and used
Singapore dollars and framed saving around sending money home on the other. Then, inserting a brand-new course into an
existing track with no notes written for it: it inherited the track's coaching immediately, an override took precedence
when set, and clearing the override returned it to inheriting.

`skills_taught` and `prerequisites` were **added as columns and accepted by the API, but deliberately given no UI and
no consumer.** Nothing reads them yet — unlocking still runs off `order_in_track`. Shipping form fields that do nothing
would be worse than not shipping them, and wiring the dependency graph touches the course-progression work that
belongs to whoever owns it. The columns exist so that work doesn't have to ask the NGO to enter the same data twice.

**Phase 4 — per-feature overrides.** Reintroduces the `ai_feature_settings` table dropped from Phase 1: per-feature
`enabled`, per-feature house rules, and a model picker. Cheap once the helper exists. `enabled` matters more than it
looks: if billing lapses mid-demo, the UI hides the button instead of showing a 503. Deferred rather than built because
nothing before Phase 4 reads it, and an empty table nobody queries is not a design, it is a liability.

## Deliberately out of scope

- **The output contracts and template placeholders** — the two things that fail silently or fatally.
- **`temperature` / `max_tokens`** — a lever that looks configurable but that nobody at an NGO can set meaningfully.
- **The event playbooks** in `generateTasks.js`. These encode the NGO's real per-category workflow, and they know it
  better than we do, so they *should* eventually be editable — but as a structured playbook editor, not a prompt box.
  Parked as a future phase, and plausibly higher value than per-feature personas.

## Open questions

- **Ownership across the team.** Phase 1 touches files owned by Bryan, Ada and Michelle. The mitigation is that the
  helper is designed so each call site's change is genuinely one line — Bryan builds the table, helper and tab; each
  owner swaps their own site. That is why `composePrompt` is a composition function rather than a central prompt store.
- **Phase 3 split.** The course teaching profile is a schema + operator-UI change (Bryan's lane) feeding a prompt in
  the Python service (Ewen's lane). Cleanest division is Bryan does the table and editing UI, Ewen does `build_messages`.
