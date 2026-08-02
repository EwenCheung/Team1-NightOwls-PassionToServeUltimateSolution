# Event Blog — implemented MVP

## User flow

- Registered participants and assigned volunteers can upload photos as soon as
  they join or are assigned to an event.
- Choosing photos stages them in the form; an explicit **Submit photos &
  experience** action uploads them together with the reflection and permission
  confirmation.
- Uploaders may add a short first-person reflection and must attest that all
  visible people agreed to public use and AI analysis.
- The operator reviews the photos and may exclude any photo.
- **Generate AI draft** works before, during or after an event and prefills a
  private draft from approved photos, submitted experiences and event details.
- The operator can edit every field, give the AI rewrite suggestions and ask it
  to rewrite the current draft. Nothing is published automatically.
- **Publish blog** saves the latest human edits, publishes explicitly and then
  opens the public post. The operator can later unpublish it.
- Anyone can read published recaps at `/blog` without signing in.

## MVP fallback

When OpenAI is unavailable, draft generation still creates a deterministic
template from the event title, timing, location, description and approved-photo
count. The operator page labels this path as a demo template. It does not claim
to have analyzed image contents, and it remains private until human review and
publication.

## Storage and access

- New participant uploads use a private Supabase Storage bucket configured by
  `SUPABASE_EVENT_PHOTO_BUCKET` (default `event-photos`).
- The existing `url` column stores either a legacy demo URL or a prefixed
  private object reference. Backend responses create short-lived signed URLs
  after role, ownership, publication and consent checks.
- Deleting an upload removes both its database row and Storage object.
- Legacy seeded photos may retain external URLs for repeatable demos.
- Each participant or volunteer can upload at most five photos per event.
  Large browser uploads are compressed to about 1 MB, and the backend enforces
  the same final file-size ceiling.

## Database setup

Apply these files in order:

1. `migration_event_blog.sql`
2. `migration_event_photo_uploads.sql`
3. Optional demo data: `seed_giftk_demo.sql`

Create the private `event-photos` bucket in Supabase Storage when demonstrating
real uploads. No Google Drive integration or Docker setup is required.

## Verification

- Backend unit tests cover AI response normalization, the deterministic demo
  fallback and image magic-byte checks.
- Existing frontend and Python tests remain part of the normal repository test
  commands.
- The frontend production build verifies the Vue changes compile.
