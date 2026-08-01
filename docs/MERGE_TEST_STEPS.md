# Post-merge test steps — PRs #19, #20, #21, #22

`main` is at merge commit `5591814`. Four PRs landed in this order:

| # | Merge | Feature |
|---|---|---|
| #19 | `6a1e6f9` | AI Settings — NGO configures how every AI feature writes |
| #22 | `69d3c72` | AI teacher taught per subject (track-level teaching profile) |
| #21 | `9744a37` | Calendar export all roles · Member terminology · staff login split |
| #20 | `5591814` | Volunteer certificate, service record, badges, attendance, no-shows |

**Nothing below has been run through a browser.** Automated checks that *did* pass: all backend files parse, the server boots and every new route registers (401 = auth-gated, not missing), frontend builds clean, 23 frontend tests pass.

---

## 0. Before anything — apply the migrations

Three migrations must be applied to the shared `team1` Supabase project. #19's and #22's were already applied by their author; **the guarded `UPDATE` at the bottom of `migration_ai_settings.sql` is new and has not been run.**

```sql
-- Run these against the team1 project, in order. All are safe to re-run.
\i migration_ai_settings.sql            -- includes the NEW guarded UPDATE
\i migration_course_teaching_profile.sql
\i migration_volunteer_badges.sql
\i seed_demo_badges.sql                 -- demo data only, optional
```

**Verify the wording fix actually took:**

```sql
SELECT org_context FROM ai_settings WHERE id = 1;
```

Must **not** contain "migrant workers" or "our beneficiaries". Should begin:
*"Passion to Serve is a nonprofit in Singapore that runs events with and for its community — the workers who help build and care for this city…"*

If it still shows the old text, the `UPDATE` didn't run. If it shows something an operator wrote themselves, that's correct — the update is deliberately guarded so it never overwrites their words.

---

## 1. Start the app

```bash
cd backend  && npm install && npm start     # :3000
cd frontend && npm install && npm run dev   # :5173
```

Auth is real Supabase login (`AUTH_DISABLED=false`). For role-by-role testing without accounts, set `AUTH_DISABLED=true` in `backend/.env` and `VITE_AUTH_DISABLED=true` + `VITE_AUTH_ROLE=<role>` in `frontend/.env`. One frontend process serves one role, so testing multiple roles at once needs a separate port pair each.

The AI teacher needs the Python service running (`ai_teacher_service/`) for section 5.

---

## 2. Landing page + login split — PR #21

No login needed.

1. Open `http://localhost:5173`.
2. Hero shows **exactly two** buttons: **Member Login** (lime) and **Volunteer Login** (teal). No third operator button.
3. Top-right of the header: a padlocked **Staff login** button. Narrow the window below `sm` — label collapses to "Staff", logo still fits, no horizontal scroll.
4. Click **Staff login** → the operator modal opens. Title reads **Staff Login**.
5. Sign in as operator → lands on `/operator`. *(The auth flow itself is unchanged; only its entry point moved.)*
6. Scroll: the eyebrow reads "Singapore · With our community". No occurrence of "migrant workers" or "beneficiary" anywhere on the page.
7. FAQ tabs read **General · Member · Volunteer · Staff**. Open the **Staff** tab — it must have items in it (an empty tab means the type strings drifted).

---

## 3. Calendar export — PR #21

**As a Member:**
1. Register for at least one event.
2. **My Calendar** → **Export** → downloads `my_events.ics`.
3. Open the file: contains only events you signed up for, with correct dates/titles/locations. Open it in a real calendar app — the events should land at the right times.
4. **Event Calendar** → **Export** works too, and gives *your* events (not the whole public listing — that's intended).

**As a Volunteer:**
5. **My Shifts** → **Add to calendar (.ics)** → downloads `my_shifts.ics` with your pending/confirmed shifts. A cancelled shift must **not** appear.

**As an Operator:**
6. **Calendar** → **Export** still works and downloads `events_export.ics`. ⚠️ **Test this one specifically** — the CORS `exposedHeaders` change in `backend/index.js` affects it, and it was subtly broken before (filename fell back to a generic name).

In all cases the downloaded filename should be the real one, not `calendar.ics`.

---

## 4. AI Settings — PR #19

As operator: **account menu → AI Settings** (`/operatoraisettings`).

1. The org description box is pre-filled and uses the **community** wording, not "migrant workers".
2. Change **Tone** to **Formal** → the preview should lose exclamation marks and read like *"Participants will benefit…"*. Switch to **Warm** → noticeably more energetic. **If tone visibly does nothing, that's the bug class #19 fixed twice — flag it.**
3. Add a house rule, e.g. *"Always mention if an event is free."* → **Save**.
4. Go to an event → **Rewrite with AI** on the description → the house rule should visibly reach the output.
5. Expand **"See exactly what the AI is told"** → block order must be org → voice → house rules → task → **contract last**.
6. Edit a field without saving → the preview reflects the *unsaved* edit; reload the page → the edit is gone (preview must not mutate the saved row).
7. **Generate tasks with AI** on an event still produces a valid task list (proves the shared prompt refactor didn't break the JSON contract).

---

## 5. AI teacher per subject — PR #22

1. As operator: **AI Teaching** page → five subject cards, each with persona + teaching notes.
2. As a member, open a **computer literacy** course, ask the AI teacher: *"I don't understand. Can you explain this simply?"* → answer should use concrete physical analogies (mouse, folder).
3. Ask the **same question** in a **financial literacy** course → answer should talk in money terms (salary, saving, sending money home). **The two answers must differ in style** — that's the whole feature.
4. As operator, set a **course-level** override on one lesson → only that lesson changes. Clear it → the lesson returns to inheriting the track default.
5. Open a course whose track has no profile → still answers, just generically. Must not error.

---

## 6. Volunteer certificate, badges, hours — PR #20

**As a Volunteer** → **Hours & Certificates**:
1. Page renders in the current theme — brand blue, ink text, `ps-card` panels. **No purple, no grey-on-grey.** It should look like the rest of the app.
2. Badges display; hour-milestone progress bar shows "X / Y hrs to next badge".
3. Streak shows **current** *and* **personal best** side by side.
4. **Attendance rate** colour is a three-tier signal — verify all three if you can seed the data: ≥90 % teal, ≥70 % amber/sun, below coral. *(This is the one thing the restyle broke and had to be fixed — worth confirming.)*
5. Sessions list paginates at 5 per page.
6. Download the **certificate** and the **service record** → both should look like formal printed documents (their own `cert-*`/`rec-*` styling, deliberately **not** the app theme). Check they print sensibly.

**As an Operator:**
7. Event → **Volunteers** tab → no-show counter shows ⚠ with a count for volunteers who missed events.
8. Complete an event → volunteer hours are **pre-populated from the event**, not typed by hand. The warning about volunteers who already have hours recorded appears when relevant.

---

## 7. Terminology sweep — PR #21

Nothing user-visible should say "beneficiary" or "migrant worker".

- Operator event page: the tab reads **Members**, not Beneficiaries.
- Announcement composer: audience option reads **All members**; the reach line reads "*N members, N volunteers*".
- `ViewResponse`: picker reads **Select Member** / "Choose a member".
- Attendance scanner error toasts say **Member**, not Beneficiary.
- Publish/unpublish toasts mention **members**.

Internal names (`beneficiary_id`, `/beneficiary/*` routes, `pages/Beneficiary/`) are **deliberately unchanged** — don't "fix" these; renaming them would break every teammate's branch and require a Supabase migration.

---

## Known gaps

- **No browser pass has been run on any of this.** Every finding above is unverified in a real UI.
- The **operator calendar export** is the highest-risk item — the CORS change touches a path that already worked, so it's the most likely regression.
- **AI features cost tokens.** Sections 4 and 5 make real OpenAI calls; they need `OPENAI_API_KEY` and will fail with a clear 503 if it's absent.
