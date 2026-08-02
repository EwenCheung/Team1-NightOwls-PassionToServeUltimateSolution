# Event Blog (AI-drafted event recaps) — Plan

## Idea

After an event, photos exist but nothing is done with them. Passion to Serve
currently writes event recaps by hand and posts them across Facebook,
LinkedIn and giving.sg. That write-up is unpaid admin work done by the same
small team the platform is meant to unburden, and because it's effort, it
often doesn't happen at all.

This feature turns event photos into a public story. At any stage of an event,
the operator generates a private AI draft from approved photos, experiences and
event details. They can edit it, give rewrite suggestions, and publish only
after human review.

### Which pain point does it trace back to?

Honestly: **not directly to either of the two the nonprofit named.** Their
stated problems are interleaved event communication and course prerequisite
tracking. This is neither.

It's worth doing anyway, but the framing matters:

- The defensible version is **"we automate a write-up they already do
  manually, across four channels."** That is real administrative load, and
  it matches the product thesis in `CLAUDE.md` ("operations is costly and
  manpower is limited, but AI and automation can absorb the coordination
  overhead that currently eats organiser time").
- The weak version is "we added a blog." A blog is not a pain point.

It also has a genuine claim on the **Social & Environmental Impact**
criterion, but only because of how consent is handled (below), not because
it exists.

### Consent is the design problem, not a checkbox

The subjects of these photos are migrant workers. Publishing identifiable
photos of them on an open page, to promote the organisation, is exactly the
situation Singapore's PDPA governs, and it's a population where "they
technically agreed" is a low bar to hide behind.

So consent is modelled as a real, per-person, opt-in decision captured at
event signup, and a photo of someone who declined is never shown to the
operator's picker and **never sent to the AI at all**. That last part is
the point: the exclusion happens before the data leaves our system, not at
render time.

This is the part of the feature most worth building properly. It's also the
part most likely to be asked about.

## Plan

Built demo-first, then hardened for real participant uploads. Beneficiaries
and volunteers registered or assigned to an event can upload
to a private Supabase Storage bucket. Google Drive sync remains out; seeded
photos exist only to keep the demo repeatable. **The AI generation is real.**

### Phase 1 — Data and consent
- `event_photos` table: one row per uploaded photo, carrying who uploaded
  it and whether that upload may be published.
- `event_blogs` table: one draft/published post per event.
- `photo_consent` on `registrations` and `volunteer_assignments`, captured
  at signup.
- Seed sample photos across the existing demo events, with a deliberate
  mix of consented and declined, so the exclusion is visible in the demo
  rather than theoretical.

### Phase 2 — AI generation
- `helpers/aiBlog.js`, following the existing `aiNotes.js` / `aiQuiz.js`
  shape: gpt-4o-mini with image inputs, given only consented photo URLs
  plus the event's title, date, location and activity type.
- Returns structured content (title, intro, body sections, closing call to
  action) so the operator edits fields rather than one blob of text.
- If the provider is unavailable, returns a labelled hardcoded MVP recap
  based only on event details and approved-photo count.

### Phase 3 — Human review and publication
- On any event: a photo picker showing consent state and a **Generate AI
  draft** action.
- A styled modal accepts optional AI guidance and creates a private draft.
- The operator edits fields or requests a rewrite, then explicitly publishes
  through a separate confirmation dialog.

### Phase 4 — Public page
- An unauthenticated `/public` route tree on the backend and `meta.public`
  routes on the frontend, serving only published posts.
- Blog index plus single post page, with a sign-up call to action so a
  logged-out reader has a path to actually joining.

### Phase 5 — Verification
- Migration applied to a scratch Postgres from scratch.
- Assertions that a non-consented photo never reaches the AI payload, that
  a draft is not readable via the public routes, and that the public routes
  work with no session cookie at all.

## Open questions

- **Does the recap name anyone?** Current assumption: no names, no
  attendance counts, no descriptions of identifiable individuals. Safer,
  and avoids the AI inventing details it can't know from a photo.
- **Who owns the upload flow long term?** It currently appears in Beneficiary
  Home/Calendars and Volunteer My Shifts. Product ownership and moderation
  responsibility still need a named operator before production rollout.
- **Multi-language.** The rest of the beneficiary surface is translated into
  six languages. The blog is English-only for now, since its audience is
  the public rather than beneficiaries. Worth revisiting if it becomes a
  beneficiary-facing surface.
- **Relevance framing.** Worth deciding as a team whether this is presented
  as an outreach feature or as an admin-load feature. The second scores
  better against the rubric.
