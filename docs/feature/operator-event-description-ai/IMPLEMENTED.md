# Operator Event Description AI Rewrite — Implemented

## Summary

The New/Edit Event form (`NewEventForm.vue`) now has two AI buttons next to the Description field:

- **"✨ Rewrite with AI"** — an operator writes a rough draft, clicks it, and the draft is replaced in place with an enticing rewrite — three short flowing paragraphs (what the event is, what the reader gains, an energetic invitation to join), written as natural prose rather than a labeled list, deliberately excited and encouraging in tone (not corporate) — that keeps every concrete fact (day, time, what it is, who it's for) from the original and is written for Passion to Serve's actual beneficiaries: migrant workers in Singapore, many not fluent English speakers, so the language stays simple, warm, and jargon-free. An "Undo" link appears next to the button to restore the pre-rewrite text at any time.
- **"🪄 Fill in details with AI"** — from the description alone, suggests the event's Title, Subheader, Category, Interest Tags, and — describing what the volunteers need, not what beneficiaries learn — Skills Needed and Languages Needed, filling in whichever of those fields are still empty. It never overwrites a field the operator has already set — click it as many times as you like, already-filled fields stay untouched. A second, smaller "✨ Suggest skills & languages with AI" button triggers the exact same action from inside the Volunteers Needed panel, for discoverability right where those two fields live.

## How it works

```mermaid
sequenceDiagram
    participant O as Operator (browser)
    participant F as NewEventForm.vue
    participant N as Express/Node
    participant AI as OpenAI

    O->>F: types rough description, clicks "Rewrite with AI"
    F->>N: POST /operator/events/rewrite-description { title, description, category }
    N->>AI: chat completion (rewrite prompt, grounded in the given text)
    AI-->>N: rewritten description
    N-->>F: { description }
    F->>F: stash original text, replace form.description
    F-->>O: rewritten text shown, "Undo" link appears

    O->>F: (optional) clicks "Undo"
    F->>F: restore stashed original, hide "Undo"

    O->>F: clicks "Fill in details with AI" (or "Suggest skills & languages" in the Volunteers panel)
    F->>N: POST /operator/events/autofill-details { description }
    N->>AI: chat completion (suggest title/subheader/category/interest_tags/skills_needed/languages_needed)
    AI-->>N: suggested fields
    N->>N: validate category + interest_tags against known value sets, cap skills/languages lists
    N-->>F: { title, subheader, category, interest_tags, skills_needed, languages_needed }
    F->>F: for each field, set only if currently empty
    F-->>O: previously-empty fields now filled; anything already set is untouched
```

## What was built

- **Backend** — `rewriteDescription` and `autofillDetails` added to `events.controller.js`, same OpenAI SDK client pattern as `match.controller.js`/`profile.controller.js`. New routes `POST /operator/events/rewrite-description` and `POST /operator/events/autofill-details`, both guarded by the existing `requireAuth("operator")` middleware on the whole `/operator` tree — no new auth code needed. Both stateless: no `event_id`, no DB read/write, work identically for both creating a new event and editing an existing one. `503` if `OPENAI_API_KEY` isn't configured, `502` on OpenAI/parse failure.
  - Rewrite's prompt instructs three flowing paragraphs (no literal section labels), an excited/encouraging tone ("like a friend enthusiastically inviting someone, not a brochure"), and explicit beneficiary-audience guidance (simple language, no idioms, "no experience needed"/"free" only if true and supported by the rough draft).
  - Autofill's prompt asks for raw JSON (`title`, `subheader`, `category`, `interest_tags`, `skills_needed`, `languages_needed`); the response is validated server-side against `VALID_CATEGORIES`/`VALID_INTEREST_TAGS` (mirroring `NewEventForm.vue`'s `CATEGORY_OPTIONS` and `constants/interests.js`'s `ALL_INTEREST_TAGS`) so a hallucinated category/tag can never reach the form, `title` is hard-truncated to 40 characters to match the field's own `maxlength`, and `skills_needed`/`languages_needed` are freeform but capped to 4 entries × 40 characters each via a shared `cleanTagList()` helper. The prompt is explicit that skills/languages describe what the *volunteers* need, not what beneficiaries learn, and that languages should only be suggested when the description clearly implies a language need — never guessed.
- **Frontend** — all three buttons (`Rewrite`, `Fill in details`, and the Volunteers-panel `Suggest skills & languages`) added to `NewEventForm.vue`. `rewriteDescription()` stashes the pre-rewrite text in `rewriteStash`; `undoRewrite()` restores it. `autofillDetails()` is one shared function called by both the top button and the Volunteers-panel button — for each of `event_name`/`subheader`/`category`/`interest_tags`/`skills_needed`/`languages_needed`, it assigns the suggested value **only if the current value is empty** — no overwrite, no per-field confirmation needed since nothing existing is ever at risk. Both `clearForm()` (New Event / Clear) and the `eventData` watcher (switching which event is being edited) reset the rewrite stash and both error states. No new UI needed for the rewrite's paragraph structure — the description field already renders with `white-space: pre-line`, so the AI's `\n\n`-separated paragraphs display cleanly without any parsing.

## Bug found and fixed along the way

The endpoint originally required both `title` and `description`, returning `400` if either was empty. The frontend button, however, only disables when `description` is empty — so an operator who writes the description before naming the event (a natural order) would hit a silent 400, surfaced only as a generic "Couldn't rewrite, try again." Fixed by making `title` optional server-side; it's still used as prompt context when present, just no longer required. Verified via Playwright: reproduced the exact 400 with an empty title, confirmed the fix resolves it, and confirmed no title still produces a good rewrite (using placeholders like "[insert day]" instead of inventing facts it wasn't given).

## Verified

Via Playwright against an isolated auth-bypassed operator test stack, with a real `OPENAI_API_KEY`:
- Button correctly disabled when the description field is empty.
- Reproduced and fixed the empty-title 400 bug (above).
- Typed a rough description ("we teach old people how to use computer, tuesday 2pm, need volunteers, free") for a "Computer Basics Workshop" event — rewrite came back in three sections, correctly picked up "free" and framed it as beginner-friendly without inventing anything beyond what was given.
- Inspected the rendered DOM directly (not just the accessibility snapshot, which flattens whitespace) to confirm real `\n\n` line breaks render as visually separate paragraphs.
- Clicked Undo — original rough text restored exactly, Undo link disappeared.
- After the tone/format revision (no literal labels, more excited/encouraging voice): re-tested with "i want to teach excel" — output was natural prose with no "Summary:"-style labels, visibly more energetic ("Join us for an exciting Excel Workshop... We can't wait to see you there!"), still fact-grounded.
- Autofill: with only the description filled in, clicked the button — Title, Subheader, Category, and one Interest Tag (Computer Literacy) all correctly populated ("Computer Skills for Seniors" / "Helping the elderly navigate technology" / Skill Enhancement / Computer Literacy) from a description that only mentioned teaching computers to seniors. Confirmed the selected-tag styling actually applied (`bg-purple-600 text-white`, not just the DOM value). Clicked the button a second time — title stayed exactly as-is, confirming the "only fill empty fields" guarantee holds on repeat clicks, not just the first one.
- Skills/languages needed: tested via curl with a description mentioning teaching computers to seniors (no language signal) — got `skills_needed: ["Teaching", "Patience with Beginners"]`, `languages_needed: []`, correctly not inventing a language requirement. Re-tested with a description explicitly needing Tamil-speaking volunteer translators — got `skills_needed: ["Translation", "Teaching", "Patience with Beginners"]`, `languages_needed: ["Tamil"]`. Then drove it through the actual UI: set Volunteers Needed to 5 to reveal the panel, clicked the new "Suggest skills & languages with AI" button inside that panel, and confirmed all six fields (title, subheader, category, 2 interest tags, 3 skills, 1 language) landed correctly as chips/selections in one click.

## Known gaps / follow-ups

- No side-by-side preview for the rewrite — the design explicitly chose replace-in-place + Undo over a preview step, since this is a low-stakes draft-field edit, not a publish action.
- Rewrite quality depends on `category` being set for tone-nudging; leaving it unset still works, just without that hint.
- Autofill deliberately stays out of true logistics fields (date/time/location/sign-up caps/how many volunteers are needed) — those are facts only the organiser knows, not something inferable from a rough description.
