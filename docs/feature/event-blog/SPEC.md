# Event Blog (AI-drafted event recaps) — Spec

## Scope

### In

- `event_photos` and `event_blogs` tables, plus a per-person `photo_consent`
  flag captured at event signup.
- Seeded sample photos on the existing demo events, with a deliberate mix
  of consented and declined uploads.
- Real AI generation: gpt-4o-mini reading the consented photos plus the
  event's own details, returning a structured draft.
- Operator flow: pick photos, generate, edit, publish.
- Public, unauthenticated blog index and post pages.

- **Post-event photo upload** for both beneficiaries and volunteers, with a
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
| `url` | text, not null | Supabase Storage public URL |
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

### RLS

`event_blogs` and `event_photos` are read through the backend service role,
so RLS is not the enforcement boundary here. The public route selects
`status = 'published'` explicitly and never joins to photos where
`consent_ok = false`. Noting this because `CLAUDE.md` prefers RLS for
role-scoped access, and this is a deliberate exception: the public reader
has no Supabase identity at all.

## API / interface

### Operator (behind `requireAuth("operator")`)

| method | path | notes |
| --- | --- | --- |
| `GET` | `/operator/events/:id/photos` | all photos, including non-consented, flagged |
| `POST` | `/operator/events/:id/blog/generate` | body `{ photoIds?: number[] }`. Generates and saves a draft. Regenerating overwrites the draft, never a published post |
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
| `POST` | `/{role}/events/:eventId/photos` | multipart. Refuses 403 unless the uploader was registered/assigned to that event |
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

### Public (mounted **before** the `requireAuth` route trees)

| method | path | notes |
| --- | --- | --- |
| `GET` | `/public/blogs?page=&numPerPage=` | published only, newest first |
| `GET` | `/public/blogs/:slugOrId` | one published post |

Returns only: blog fields, event title/date/location, and the URLs of
photos that are both `consent_ok = true` and not excluded. No uploader
identities, no attendee lists, no registration data. A draft returns 404,
not 403, so its existence isn't disclosed.

## UI

### Operator — event page, new "Blog" tab

- **Empty (no photos):** "No photos uploaded for this event yet." Generate
  is disabled with the reason shown, not just greyed.
- **Photo picker:** grid of thumbnails. Photos without consent render
  dimmed, locked, with a "No photo consent" chip and cannot be selected.
  This is visible rather than hidden, so the operator understands why the
  set is smaller than what was uploaded.
- **Generating:** button shows a spinner and disables. Expect several
  seconds; vision calls are slower than text.
- **Draft:** an "AI-generated draft — review before publishing" banner at
  the top, per the `CLAUDE.md` convention. Title, intro, each body section
  and the closing are editable inputs. Two actions: Save, and Publish.
- **Published:** banner switches to "Published", shows the public link and
  an Unpublish action.
- **Error:** if generation fails (no API key, provider down), an inline
  message explaining what failed and that nothing was saved. The existing
  draft, if any, is left untouched.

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

### Fallback

- No `OPENAI_API_KEY`: the endpoint returns a clear configuration error.
  Nothing is saved, and the operator sees why rather than a generic 500.
- Provider error or malformed JSON: same. An existing draft is never
  clobbered by a failed regeneration.
- The public page is entirely independent of the AI service. If OpenAI is
  down mid-demo, published posts still render.

### Human confirmation

Generation writes a **draft only**. A post becomes publicly readable solely
via an explicit publish click by an operator. There is no path by which
generated text reaches the public page unreviewed, which is the
`CLAUDE.md` rule that AI-generated content never auto-executes anything
irreversible.
