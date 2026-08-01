# AI Configuration Settings — What exists

*For a teammate who wasn't involved. Covers Phases 1–3; Phase 4 is not built.*

## The one-paragraph version

Passion to Serve staff can now change how every AI feature on the platform writes and teaches, from a settings screen,
without a developer. Before this, the sentence *"(Passion to Serve, running events for migrant workers in Singapore)"*
was copy-pasted into five separate prompt files, `gpt-4o-mini` was hardcoded in five more, and the AI teacher used one
fixed personality for every course. All of that is now editable data. **The prompts themselves did not move into the
database** — they're still in code, versioned and reviewed. Only the *voice* layer became data.

## Where to find it

Operator → avatar menu → **AI Settings**. Two tabs:

| Tab | Route | What it controls |
| --- | --- | --- |
| **How the AI writes** | `/operatoraisettings` | Org description, house rules, tone, plain language |
| **How the AI teaches** | `/operatoraiteaching` | Teaching persona and subject notes, per subject (track) |

## The four writing settings

| Field | Example | Affects |
| --- | --- | --- |
| **About your organisation** | *"…many of whom are reading in their second or third language."* | All six operator AI features |
| **House rules** | *"Always mention if an event is free."* | All six |
| **Tone** | Warm / Neutral / Formal | All six (little visible effect on the task board) |
| **Plain language** | on/off | Beneficiary-facing only — event descriptions, announcements, form questions |

Reading level deliberately does **not** apply to staff-facing output; a simplified Kanban board is a worse board.

## How a prompt gets built

Every AI call goes through `composePrompt(featureKey, { task, contract })` in `backend/helpers/aiSettings.js`, which
assembles blocks in a fixed order:

```
1. org_context      ← editable
2. tone + plain language  ← editable
3. house_rules      ← editable
4. task             ← in code; all data interpolation lives here
5. contract         ← in code, ALWAYS LAST
```

**The ordering is the safety mechanism.** Later instructions win with these models, so operator-authored text sits
before the output contract and cannot break the JSON each caller parses. Nothing typed in the UI can reach layer 5.
Operators can see the assembled result read-only under *"See exactly what the AI is told."*

## How the AI teacher gets course context

This is the part that crosses services. The Python service has **no database connection and doesn't need one** — the
Node proxy was already the single point every chat request passes through, so it does the lookup and passes plain
optional fields.

```mermaid
sequenceDiagram
    participant B as Beneficiary<br/>(CourseDetail.vue)
    participant N as Node<br/>ai-teacher.controller.js
    participant DB as Supabase
    participant P as Python<br/>ai_teacher_service

    B->>N: POST /beneficiary/ai-teacher/chat<br/>{ transcript, history, message, courseId }
    N->>DB: SELECT ai_settings (30s cache)
    N->>DB: COALESCE(course override, track default)<br/>courses LEFT JOIN course_tracks
    Note over N: best-effort — a failed lookup<br/>costs tailoring, never the answer
    N->>P: POST /chat<br/>+ orgContext, courseTitle,<br/>persona, teachingNotes<br/>(courseId stripped)
    P->>P: build_messages() composes<br/>persona → org → notes → transcript
    P-->>N: { reply }
    N-->>B: { reply }
```

`courseId` is stripped before forwarding — it isn't in the Python schema and FastAPI would reject it. There's a test
pinning that.

**It demonstrably works.** Same question on two courses:

- *Computer literacy* → defines "file manager" and "double click", compares a folder to a paper folder
- *Financial literacy* → uses Singapore dollars, frames saving around sending money home

Neither behaviour is in any prompt file. Both come from `teaching_notes` an operator can edit.

### The profile lives on the TRACK, not the course

This is the part to understand before changing anything here. `course_tracks` holds the default; `courses.teaching_*`
is an **override**, and `NULL` means inherit:

```sql
COALESCE(c.teaching_persona, t.teaching_persona)
COALESCE(c.teaching_notes,   t.teaching_notes)
```

Because how you teach is a property of the *subject*, not the individual video. A first version stored it per course and
failed the obvious question — what happens when staff add a sixth computer lesson? It would have arrived with no notes
and fallen back to the generic teacher, and staff would re-enter the same coaching forever. Now a new course in an
existing track is correctly taught with **zero work from anyone**. Verified by inserting one and checking.

Clearing a course override is how you return it to inheriting — there is deliberately no separate "reset" action to
drift out of step with that. Note in the UI that a course's edit box seeds from its **own** override only, never the
inherited value: seeding it with inherited text would make the first save silently copy the subject default onto every
lesson, destroying the inheritance.

## Decisions worth knowing before you change this

**Settings are global, one row.** Not per-operator, because six of the eleven AI call sites are triggered by
beneficiaries or volunteers and have no operator in scope — per-operator would need a global fallback anyway. Also the
AI's voice is the *organisation's* public voice; two staff shouldn't produce differently-toned announcements.
**Consequence to be aware of: one person editing changes it for everyone**, including mid-demo.

**There is no language setting, on purpose.** Language is already per-user three layers deep (`useAiTeacherChat` binds
it to the UI locale, `aiNotes.js` takes a `lang`, `course_notes_translations` stores per-language copies). A global
default would be a fourth source of truth and couldn't serve a Bengali and a Tamil reader at once.

The general test: *is this a property of the organisation, or of the person reading?* Org-level belongs in settings;
person-level belongs on their profile or in the request.

**Tone words must not appear in task bodies or contracts.** Two bugs were found this way — the event-rewrite contract
said *"a warm invitation"*, and the seeded org description said *"we are warm and practical"*. Because the contract is
composed last and settings can't override it, a tone word sitting there silently beat the operator's choice and made
the control look broken. If you add an AI feature, keep voice out of your prompt and let the settings supply it.

**Everything falls back.** `getAiSettings()` never throws — an unreachable settings table logs once and composes with
built-in defaults in `DEFAULT_SETTINGS`, which are kept identical to the migration seed. Teaching-profile lookup is
wrapped too. None of this is allowed to cost a user their result.

## Files

| Area | Files |
| --- | --- |
| Schema | `migration_ai_settings.sql`, `migration_course_teaching_profile.sql`, `database.sql` |
| Composition | `backend/helpers/aiSettings.js`, `backend/utils/eventRewritePrompt.js` |
| Wired prompts | `backend/utils/generateTasks.js`, `backend/controllers/operator/{events,announcements}.controller.js` |
| Settings API | `backend/{models,controllers,routes}/operator/ai_settings.*` |
| Courses API | `backend/{models,controllers,routes}/operator/courses.*` |
| Teacher | `backend/controllers/beneficiary/ai-teacher.controller.js`, `ai_teacher_service/{schemas,chat,main}.py` |
| UI | `frontend/src/pages/Operator/{AiSettings,AiTeaching}.vue`, `frontend/src/constants/aiTabs.js` |

## Not built

- **Phase 4** — per-feature enable/disable, per-feature house rules, model picker. `ai_feature_settings` was designed
  and deliberately dropped; making house rules global removed the only reason Phase 1 needed it.
- **`skills_taught` / `prerequisites`** — columns exist and the API accepts them, but nothing reads them and there is
  no UI. Course unlocking still runs off `order_in_track`. They're there so the dependency-graph work doesn't have to
  ask the NGO to enter the same data twice.
- **Volunteer and beneficiary call sites** — AI notes, quiz, and volunteer matching still have their own hardcoded
  voice. `composePrompt` is written to serve them; they just haven't been switched over. Each is a one-line change.
- **Editable event playbooks** — the per-category workflows in `generateTasks.js` encode the NGO's real process and
  arguably *should* be theirs, but that needs a structured workflow editor, not a text box.
