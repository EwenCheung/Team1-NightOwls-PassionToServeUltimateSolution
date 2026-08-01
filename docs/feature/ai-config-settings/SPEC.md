# AI Configuration Settings — Spec

## Scope

**In (Phase 1)**
- `ai_settings` — one singleton table, four editable fields
- `backend/helpers/aiSettings.js` — feature registry, cached read, `composePrompt`
- The six operator call sites switched to composed prompts, with their hardcoded org/tone text removed
- `GET`/`PUT /operator/ai-settings` so Phase 2 is pure UI

**Out (Phase 1)**
- The settings tab UI (Phase 2)
- Volunteer and beneficiary call sites (Phase 3+) — the helper is written to serve them, they just aren't switched yet
- Per-course teaching profiles (Phase 3)
- `ai_feature_settings`: per-feature enable/house-rules/model (Phase 4)
- Editable event playbooks, `temperature`/`max_tokens`, editable output contracts (out entirely — see PLAN)

## Data model

```sql
CREATE TABLE public.ai_settings (
    id                        INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),  -- singleton
    org_context               TEXT,
    house_rules               TEXT,
    tone                      TEXT NOT NULL DEFAULT 'warm',    -- warm | neutral | formal
    beneficiary_reading_level TEXT NOT NULL DEFAULT 'simple',  -- simple | standard
    updated_by                INTEGER REFERENCES operators(operator_id) ON DELETE SET NULL,
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

`CHECK (id = 1)` enforces the singleton in the database rather than by convention. `tone` and
`beneficiary_reading_level` are `CHECK`-constrained to their enums, so an invalid value cannot be stored even if the
API validation is bypassed.

The row is seeded by the migration with a real `org_context` and a `NULL` `house_rules` — the first should read as
"edit this", the second as "add your own".

## Feature registry

Hardcoded in `backend/helpers/aiSettings.js`, not a table — the set of AI features changes only when code changes.

| key | label | audience | Phase |
| --- | --- | --- | --- |
| `event_tasks` | Event task generation | staff | 1 |
| `event_rewrite` | Event description rewrite | beneficiary | 1 |
| `event_autofill` | Event field autofill | staff | 1 |
| `event_form_questions` | Sign-up form questions | beneficiary | 1 |
| `announcement_rewrite` | Announcement rewrite | beneficiary | 1 |
| `announcement_autofill` | Announcement field autofill | staff | 1 |
| `ai_notes`, `ai_quiz`, `ai_teacher`, `volunteer_match` | — | beneficiary / volunteer | 3+ |

In Phase 1 the registry carries one load-bearing field: `audience`, which decides whether
`beneficiary_reading_level` applies. `staff` output is never simplified — staff are not the constrained readers, and a
simplified Kanban board is a worse board. The rest of the registry (labels, descriptions) exists for the Phase 2 UI to
render and for Phase 4 to key per-feature rows off.

## Prompt composition

`composePrompt(featureKey, { task, contract })` assembles blocks in a fixed order, skipping any that are empty:

```
1. org_context     "About the organisation you are writing for: …"
2. voice           tone sentence + reading-level sentence (the latter only if audience is beneficiary)
3. house_rules     "House rules from the organisation — follow these unless they
                    conflict with the required output format: …"
4. task            the caller's own prompt body; all data interpolation lives here
5. contract        the caller's output-format requirement            ← ALWAYS LAST
```

Ordering is the safety mechanism. Later instructions win with these models, so operator-authored house rules sit
*before* the contract and cannot override it. The contract is never reachable from settings.

### Interface

```js
export const AI_FEATURES;                    // [{ key, label, audience, description }]
export async function getAiSettings();       // cached row + resolved defaults
export async function composePrompt(key, { task, contract });
export function invalidateAiSettingsCache();
```

## Caching

One row read on every AI call would be wasteful on already latency-heavy paths. In-process cache, **30 second TTL**,
busted immediately on write.

The TTL rather than a pure write-bust is deliberate: Netlify may run more than one backend instance, and an instance
that didn't serve the write would otherwise hold a stale cache indefinitely. Thirty seconds bounds that without adding
a cache-invalidation channel. A settings change taking up to half a minute to propagate is fine; inconsistent AI voice
across instances for hours is not.

## API

```
GET  /operator/ai-settings   → { settings: {...}, features: [...registry] }
PUT  /operator/ai-settings   ← { org_context?, house_rules?, tone?, beneficiary_reading_level? }
```

Both require `requireAuth("operator")`. `PUT` is a partial update: omitted fields are left alone.

**Validation** — `tone` and `beneficiary_reading_level` must be in their enums; `org_context` capped at 2000 characters
and `house_rules` at 1000. The caps exist because every character is billed on every AI call at every site, so an
accidental paste of a whole policy document is a recurring cost, not a one-off.

`updated_by` comes from the session, never from the request body.

## UI states (Phase 2, specified here so Phase 1's API is the right shape)

| State | Behaviour |
| --- | --- |
| Loading | Skeleton; controls disabled |
| Loaded, never edited | Defaults shown, `org_context` pre-filled, `house_rules` empty with a worked placeholder |
| Dirty | "Save" enabled; preview reflects **unsaved** values |
| Previewing | Sample output pane shows a spinner; previous output stays visible underneath |
| Save failed | Inline error, edits preserved, never silently reverted |
| AI not configured (`OPENAI_API_KEY` missing) | Tab still loads and saves; preview shows "AI isn't configured on this server" |

## AI behaviour

**Inputs:** organisation context, house rules, tone, reading level — all operator-authored, all optional.
**Outputs:** unchanged. This feature alters no output contract; every existing parser keeps working.

**Fallback:** if the settings read fails for any reason, `composePrompt` logs once and composes with built-in defaults.
An unreachable settings table must never take down task generation — this is a preference layer, not a dependency.

**Human confirmation:** unchanged and still required. AI-generated content stays labelled as AI-generated and nothing
irreversible auto-executes. Settings change how a draft reads, never whether a draft is sent.

**Prompt injection:** operator-authored text enters the prompt, so it is technically injectable — but the operator is a
trusted role already able to edit these events directly, none of these calls expose tool use, and the contract is
appended after the injectable text. The realistic failure is a badly-worded house rule producing odd copy, which the
Phase 2 preview surfaces before it is saved.

## Risks

| Risk | Mitigation |
| --- | --- |
| Prompt regression when hardcoded org/tone text is removed | Compose and diff against the previous prompt for each of the six sites before switching; verify output is still sane |
| Settings table unreachable | Fall back to built-in defaults, log, never throw |
| Cost creep from a long `org_context` | Character caps, applied server-side |
| Six call sites owned by three people | One-line change per site; the helper carries all the logic |
| NGO never opens the tab | Accepted. `org_context` is the field most likely to be edited because it is the one about them |
