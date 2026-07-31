# Beneficiary Onboarding — Spec

## Scope

**In:**
- Onboarding modal (`Onboarding.vue`) collects: phone number, optional profile photo, course interests, activity interests, learning goal, starting knowledge. Name is shown for confirmation but is read-only (not editable anywhere in the app today; not introduced here).
- `beneficiaries.profile_completed` boolean, computed server-side, replacing the `!!telegram` heuristic used in two places.
- One shared frontend helper (`isProfileComplete`) used by both the router guard and `Home.vue`.

**Out (explicitly, so it doesn't get re-litigated):**
- Editing `name` — read-only in this flow; making it editable is a separate future change.
- Any consumption of `interests` / `activity_tags` / `learning_goal` / `starting_knowledge` by a recommendation engine — this spec only covers collecting and storing them. Planning/recommendation logic is future work.
- Editing onboarding fields after first submission (no `/profile` edit UI for these fields yet) — same limitation that already exists for `telegram` today.
- Telegram handle collection — dropped from onboarding; column stays for operator attendance-validation use elsewhere.
- Phone/OTP as an *authentication* method — not in scope; root `CLAUDE.md` updated separately to reflect email+password as the actual auth method. The `phone` column here is repurposed purely as a contact-info field, not an identity/OTP field.
- Preferred-language selection — a teammate is separately building a language toggle (unmerged at time of writing); deliberately left out of this feature's schema/UI to avoid colliding with that work.

## Data model

`ALTER TABLE beneficiaries` (see `migration_beneficiary_onboarding.sql`):

| Column | Type | Notes |
|---|---|---|
| `phone` | `TEXT` | already exists (from `migration_supabase_auth.sql`, originally for a phone-OTP path that was dropped). Repurposed here as onboarding's required contact field, replacing Telegram. |
| `interests` | `TEXT[]` | subset of `computer_literacy`, `language_literacy`, `financial_literacy` — matches `courses.track` exactly |
| `activity_tags` | `TEXT[]` | subset of `sports_fitness`, `health_wellness`, `social_activities`, `arts_creativity` |
| `learning_goal` | `TEXT` | free text, "What do you want to learn?" |
| `starting_knowledge` | `JSONB` | optional self-assessment, keyed by track: `{ computer_literacy: "beginner" \| "some_experience" \| "confident", ... }`. Only asked for tracks present in `interests`; entirely skippable. |
| `profile_completed` | `BOOLEAN NOT NULL DEFAULT false` | set server-side in `updateProfilePg` |

`profile_completed` derivation: `true` once, after applying the current update, the row has non-null `phone`, non-null `learning_goal`, and at least one of `interests` / `activity_tags` non-empty (step 3's UI lets a beneficiary satisfy "pick at least one" with either field, so completion mirrors that instead of requiring `interests` specifically). `starting_knowledge` and photo stay fully optional.

No RLS changes beyond what already exists for `beneficiaries` (self-row read/write once Supabase RLS lands per root `CLAUDE.md` conventions — unchanged by this feature).

## API / interface

No new endpoints. Existing `PATCH /beneficiary/profPg/` (multipart form, already supports `req.file` for photo) gains new writable fields:

Request body (multipart):
```
phone: string
interests: string[]        (repeated form field or JSON-encoded array — match existing array-handling convention in the codebase)
activity_tags: string[]
learning_goal: string
starting_knowledge: object (JSON-encoded, e.g. { "computer_literacy": "beginner" }, optional)
picture: file (optional, existing upload path)
```

Response: unchanged shape, `{ message, profile }`, `profile` now includes the new columns.

`GET /auth/me` response gains: `interests`, `activity_tags`, `learning_goal`, `starting_knowledge`, `profile_completed` (`phone` is already returned today).

## UI

**Onboarding modal** (`components/Modal/Onboarding.vue`), 5 pages:
1. Welcome (unchanged).
2. Your profile — name shown read-only, phone number (required, replaces Telegram as the contact field), photo upload (optional).
3. Interests — two labeled multi-select groups on one page: "Courses you're interested in" (3 tracks) and "Activities you enjoy" (4 tags), reusing the existing `CBD` toggle component. At least one selection total required to advance.
4. Your goals — `learning_goal` (short free-text, required) and a per-track skill-level self-assessment for `starting_knowledge`: one 3-option picker (Beginner / Some experience / Confident) per track the beneficiary selected as an interest in step 3, entirely optional/skippable.
5. Done (unchanged, renumbered from page 4).

Loading/error states: unchanged pattern from current implementation (`loading` ref disables Finish button, `generalError` shows inline on the final page).

**Completeness gate** (`router/index.js`, `Home.vue`): both replace `!!userProfile.telegram` with `isProfileComplete(userProfile)` from the new composable. Behavior (redirect to `/home?isNew=True` when incomplete) is unchanged — only the derivation moves.

## AI behavior

Not applicable — this feature only collects and stores data; no AI call is made here. (`learning_goal`/`starting_knowledge` are intended as future inputs to a Planning/recommendation feature, out of scope per above.)
