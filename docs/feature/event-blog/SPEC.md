# Event Blog (AI-drafted event recaps) — Spec

## Scope

### In

- `event_photos` and `event_blogs` tables, plus a per-person `photo_consent`
  flag captured at event signup.
- Seeded sample photos on the existing demo events, with a deliberate mix
  of consented and declined uploads.
- Real AI generation: gpt-4o-mini reading the consented photos plus the
  event's own details, returning a structured draft.
- Operator flow: review photos, generate a private AI draft at any time, edit it
  or request an AI rewrite with suggestions, then explicitly publish.
- Public, unauthenticated blog index and post pages.

- **Joined-event photo upload** for both beneficiaries and volunteers, with a
  subject-consent attestation at the point of upload.

### Explicitly out

Listed so it doesn't get re-litigated. These are hackathon scope cuts, not
design objections.

- **Google Drive sync.** The original description had photos compiled in a
  Drive folder. Dropped: it needs OAuth setup and a service account we
  don't have, and Supabase Storage is already wired up in
  `helpers/uploadFile.js`.
- **Face detection, blurring or cropping.** Consent is handled per uploader,
  not per detected face. A photo containing a person who declined is
  excluded by the operator, not automatically edited.
- **Auto-posting to Facebook / LinkedIn / giving.sg.** The blog is the
  artefact; syndication is manual copy-paste for now.
- **Translation.** English only. The rest of the beneficiary surface is
  translated into six languages, but this page's audience is the public.
- **Comments, reactions, sharing.** Read-only page.

## Data model

### New table: `event_photos`

| column | type | notes |
| --- | --- | --- |
| `photo_id` | identity PK | |
| `event_id` | FK → `events` | cascade delete |
| `url` | text, not null | legacy/demo HTTP URL or a prefixed private Storage object reference |
| `caption` | text | optional, uploader-supplied |
| `uploader_role` | text, not null | `'beneficiary' \| 'volunteer' \| 'operator'` |
| `uploader_id` | int | no FK: points at one of three tables, same reasoning as `announcement_reads.recipient_id` |
| `consent_ok` | boolean, not null, default false | **denormalised from the uploader's signup consent at upload time** |
| `excluded_by_operator` | boolean, not null, default false | operator can drop a photo without deleting it |
| `created_at` | timestamptz, default now() | |

### Two consents, not one

`consent_ok` and `subject_consent_attested` answer different questions, and
collapsing them was a real hole in the first version of this design:

| column | question | who answers |
| --- | --- | --- |
| `consent_ok` | Did the uploader agree to appear publicly? | the uploader, at signup |
| `subject_consent_attested` | Did everyone *in the frame* agree? | the uploader, at upload |

A volunteer who consented for themselves cannot answer for the people in
their group shot. No automated check can either — running face recognition
over migrant workers to enforce a privacy rule would be a worse cure than
the disease. So the person who was actually in the room attests to it, and
the operator's review is the backstop.

A photo needs **both**, plus `NOT excluded_by_operator`, before it can be
sent to the AI or shown publicly. That is one expression, `USABLE_PHOTO`, in
`models/operator/eventBlog.model.js`, and the public model matches it.

`consent_ok` is deliberately a snapshot on the photo rather than a live join
back to the signup row. If someone withdraws consent later, that must not
silently rewrite the provenance of an already-published post; withdrawal is
handled by the operator unpublishing, which is a human decision. It also
means the AI-eligibility check is one column, not a three-way join, which
makes it much harder to get wrong.

### New table: `event_blogs`

| column | type | notes |
| --- | --- | --- |
| `blog_id` | identity PK | |
| `event_id` | FK → `events`, unique | one post per event |
| `operator_id` | FK → `operators` | who generated/owns it |
| `title` | text, not null | |
| `intro` | text | |
| `body` | jsonb, not null | `[{heading, paragraphs: [...]}]` |
| `closing` | text | call to action |
| `hero_photo_id` | FK → `event_photos` | nullable |
| `status` | text, not null, default `'draft'` | `'draft' \| 'published'` |
| `ai_generated` | boolean, not null, default true | drives the UI label |
| `ai_model` | text | recorded for provenance |
| `edited_by_operator` | boolean, not null, default false | set on first save |
| `published_at` | timestamptz | null while draft |
| `created_at` / `updated_at` | timestamptz | |

`body` is structured rather than one markdown blob so the operator edits
discrete sections and the public page controls its own typography. It also
keeps the AI from returning a wall of text.

### Changed tables

- `registrations.photo_consent` — boolean, not null, default false.
- `volunteer_assignments.photo_consent` — boolean, not null, default false.

Default false, not true. Consent has to be given, not withheld.

### Storage

Participant uploads use a separate private Supabase bucket. The database
stores a prefixed private object reference in the existing `url` column, not
a permanent public URL. Legacy seeded HTTP URLs keep working. Operator, AI
and public responses receive short-lived signed URLs only after ownership,
publication and consent filters have run. Removing an upload also removes
the underlying Storage object.

## API / interface

### Operator (behind `requireAuth("operator")`)

| method | path | notes |
| --- | --- | --- |
| `GET` | `/operator/events/:id/photos` | all photos, including non-consented, flagged |
| `POST` | `/operator/events/:id/blog/generate` | body `{ photoIds?: number[], instructions?: string, currentDraft?: object }`. Available at any event time; creates or replaces a private draft |
| `GET` | `/operator/events/:id/blog` | current draft or published post |
| `PATCH` | `/operator/blogs/:blogId` | edit title/intro/body/closing/hero. Sets `edited_by_operator = true` |
| `PATCH` | `/operator/blogs/:blogId/publish` | draft → published, stamps `published_at` |
| `PATCH` | `/operator/blogs/:blogId/unpublish` | published → draft, hides it publicly |

Editable columns go through an allowlist, matching the fix already applied
to `editAnnouncement` and `editCalendarEvent`.

### Uploads (mounted into BOTH the beneficiary and volunteer trees)

The same router serves both roles; the controller reads the role from
`req.session.user.type`, never from the request body, so a beneficiary
cannot upload as a volunteer by changing a field.

| method | path | notes |
| --- | --- | --- |
| `POST` | `/{role}/events/:eventId/photos` | multipart. Available immediately after the uploader registers/is assigned; refuses 403 for unrelated users |
| `GET` | `/{role}/events/:eventId/photos` | the uploader's **own** photos only |
| `DELETE` | `/{role}/events/photos/:photoId` | ownership enforced in the query |
| `PATCH` | `/{role}/events/:eventId/photo-consent` | change their mind later; also rewrites `consent_ok` on photos they uploaded |

Uploads are never *refused* for lacking consent — the photo is stored and
marked unusable. Refusing would push people to share photos through
WhatsApp instead, where none of this applies.

Photos use a separate multer instance (`photoUpload`) accepting JPEG, PNG,
WEBP and GIF. The shared `upload` only accepts `.ics` and `.png`, which
would have rejected essentially every real phone photo. HEIC gets its own
error message since iPhones shoot it by default.

To keep the MVP within predictable Storage usage, the browser compresses
large images to about 1 MB and the backend rejects anything larger. Each
uploader may keep at most five photos for one event.

### Public (mounted **before** the `requireAuth` route trees)

| method | path | notes |
| --- | --- | --- |
| `GET` | `/public/blogs?page=&numPerPage=` | published only, newest first |
| `GET` | `/public/blogs/:slugOrId` | one published post |

Returns only: blog fields, event title/date/location, and short-lived URLs of
photos that have uploader consent, subject attestation and no operator exclusion. No uploader
identities, no attendee lists, no registration data. A draft returns 404,
not 403, so its existence isn't disclosed.

## UI

### Operator — event page, new "Blog" tab

- **Empty (no photos):** "No photos uploaded for this event yet." Generation
  is disabled with the reason shown, not just greyed.
- **Photo picker:** grid of thumbnails. Photos without consent render
  dimmed, locked, with a "No photo consent" chip and cannot be selected.
  This is visible rather than hidden, so the operator understands why the
  set is smaller than what was uploaded.
- **Generating:** button shows a spinner and disables. Expect several
  seconds; vision calls are slower than text.
- **AI guidance modal:** styled in-app dialog explains that the result is a
  private draft and accepts optional operator suggestions.
- **Draft:** shows editable fields, AI rewrite guidance, Save and Publish.
- **Publish confirmation:** styled in-app dialog says the latest edits are
  saved first and the post becomes public only after explicit approval.
- **Published:** opens the public post and remains editable/unpublishable.
- **AI unavailable:** a deterministic private template is created from event
  details, timing and approved-photo count, with a visible demo-fallback label.

### Public — `/blog` and `/blog/:id`

- `meta: { public: true }`, matching the existing login route, so the
  router guard lets a logged-out visitor through.
- **Index:** cards with hero photo, event title, date, and an excerpt.
- **Empty:** "No stories published yet."
- **Post:** hero image, title, intro, sections, photo gallery, closing, and
  a "Join our next event" call to action linking to signup.
- No app chrome that implies a session. A logged-out reader must not see a
  header offering beneficiary or operator navigation.

## AI behavior

### Inputs

- Up to 8 consented photo URLs (`image_url` parts, `detail: "low"` to keep
  cost and latency sane).
- Event title, description, activity type/interest tags, date, location.
- Any uploader captions on the selected photos.
- Optional operator rewrite instructions and the current editable draft.

**Never sent:** photos where `consent_ok = false` or
`excluded_by_operator = true`, uploader names, attendee lists, or any
personal data beyond the image itself.

### Output

```json
{
  "title": "...",
  "intro": "...",
  "body": [{ "heading": "...", "paragraphs": ["...", "..."] }],
  "closing": "..."
}
```

Requested via `response_format: { type: "json_object" }`, matching
`aiNotes.js` and `aiQuiz.js`.

### Prompt constraints

The model is instructed to:

- Write warmly and concretely about what visibly happened, in plain English.
- **Never name or describe an identifiable individual**, and never guess
  someone's nationality, religion, employer or immigration status.
- **Never invent attendance numbers, quotes or outcomes.** If the photos
  don't show it, it doesn't go in.
- Not use the word "beneficiary" in public copy. It's the internal term;
  in a public recap it reads as othering.
- Match tense to whether the event is upcoming, in progress or completed.
- Follow operator rewrite suggestions unless they conflict with privacy or
  factuality rules.

### Fallback

- No `OPENAI_API_KEY`, provider error or malformed JSON: use a deterministic
  event-detail-based MVP fallback. It does not claim to have analysed image
  contents and is labelled as a demo fallback.
- The public page is entirely independent of the AI service. If OpenAI is
  down mid-demo, published posts still render.

### Human review and publication

**Generate AI draft** never publishes. The operator sees the structured draft,
edits any field, and can provide suggestions for another AI rewrite. A separate
**Publish blog** action saves the latest edits and requires confirmation in a
styled application dialog. Only then does the post appear publicly.
