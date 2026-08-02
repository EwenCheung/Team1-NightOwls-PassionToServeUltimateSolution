# Event Blog — MVP demo

## Before presenting

1. Run the backend and frontend normally. Docker is not required.
2. Apply `migration_event_blog.sql`, `migration_event_photo_uploads.sql` and
   `seed_giftk_demo.sql`.
3. Create a private Supabase Storage bucket named `event-photos` if you want
   to demonstrate a new upload.
4. Open an ended event as an operator and select its **Blog** tab.
5. Open `/blog` in another window to show the public result.

An OpenAI key gives the full image-analysis demonstration. Without one, the
same workflow remains demonstrable with a visibly labelled event-detail-based
fallback.

## Demo flow

### 1. Upload after joining

Sign in as a registered participant or assigned volunteer. Open one of your
events and upload one or more photos. Add an optional reflection and confirm
that everyone visible agreed to public use and AI analysis, then select
**Submit photos & experience**.

The MVP uses registration or assignment as the eligibility check; it does not
wait for a separate attendance-completed field.

### 2. Review the photo set

As the operator, show that photos without both consent confirmations are dimmed
and never sent to the AI or published. The operator can remove another photo
from the compilation without deleting the upload.

### 3. Compile and publish

Click **Compile to blog**. Confirm the message explaining that the result will
be published. The backend analyzes up to eight approved photos with the event
description, writes the recap and publishes it in one action. After success,
the app opens the new public blog post automatically.

If OpenAI is unavailable, the result uses only the event title, location,
description and approved-photo count. The page says **Published with demo
fallback**, so the hardcoded MVP path is not misrepresented as image analysis.

### 4. Show the public blog

From the opened `/blog/:id` post, show that only approved photos appear.
Return to the operator tab to edit the text or click **Unpublish**.

## Honest product claim

This reduces the manual work between “people shared event photos” and “the
organisation has a public recap.” It can encourage future participants by
showing real community moments, and it can give volunteers a visible record of
their contribution. Those outcomes should be measured; they are not guaranteed
merely because the feature exists.

## If something fails

| Problem | MVP response |
| --- | --- |
| OpenAI key missing or provider fails | A labelled demo fallback is published, so the workflow remains showable. |
| No approved photos | Compile stays disabled; add or approve at least one photo. |
| Event has not ended | Participants may upload, but the backend still refuses blog compilation. |
| Public post is missing | Confirm that compilation completed and the post was not unpublished. |
