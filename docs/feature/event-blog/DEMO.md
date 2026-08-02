# Event Blog — demo script

About 3 minutes, or 4 with the upload step. The one thing to land: **the AI writes the recap, but a
person decides what it may look at and what gets published.**

---

## Before you present

**Ten minutes before, not while people are watching.**

1. Backend and frontend both running. `OPENAI_API_KEY` set in `backend/.env`.
2. `migration_event_blog.sql` and `seed_event_photos.sql` already run.
3. Logged in as **operator**, on the event, **Blog tab already open**.
4. A **second browser window in incognito**, already at `http://localhost:5173/blog`.
   Have it side by side or on another desktop, ready to switch to.
5. The post is **unpublished**, so you can publish it live.

### Reset to a clean state

Run this if you've rehearsed and need to start over:

```sql
-- Back to: seeded draft, unpublished, nothing on the public page
UPDATE event_blogs SET status = 'draft', published_at = NULL;
UPDATE event_photos SET excluded_by_operator = FALSE;
```

Then re-run `seed_event_photos.sql` if you want the original draft text back.

---

## The demo

### 1. The problem (15 seconds)

> "Passion to Serve runs events almost every week. Afterwards, someone has to
> write it up and post it to Facebook, LinkedIn and giving.sg by hand. It's
> unpaid admin work on top of running the event, so most of the time it
> just doesn't happen."

Don't call it "a blog". Call it the write-up they already do manually.

### 2. Where the photos come from (25 seconds, optional)

Skip this if you're tight on time; the seeded photos carry the demo fine.

Log in as a **volunteer**, go to My Shifts, find a shift that has finished,
click **Add photos from this event**.

> "After an event, whoever was there uploads their photos. Note the
> checkbox: 'everyone in these photos is happy to appear publicly.' The
> uploader agreed to appear when they signed up, but they can't answer for
> the other people in the frame, so they confirm that separately."

Upload one without ticking it. It appears greyed out, marked "Not for
publishing".

> "It's still saved. We don't refuse it, because then people just send
> photos over WhatsApp instead and none of this applies. We just won't
> publish it."

### 3. The photos, and the part that matters (40 seconds)

Point at the photo grid.

> "After the event, volunteers and participants upload their photos. Here are
> four of them."

Point at the dimmed one.

> "This one is locked. The person who uploaded it didn't agree to appear
> publicly, so the operator can't select it. More importantly, it is never
> sent to the AI at all. The exclusion happens before anything leaves our
> system, not when the page renders."

**Pause here.** This is your strongest moment and it's easy to rush past.

> "These are migrant workers. Publishing their faces on an open page to
> promote us is exactly what Singapore's PDPA governs. So consent is opt-in
> at signup, and it defaults to no."

### 4. Generate it live (40 seconds)

Click **Regenerate**.

> "The model reads the actual photos, plus the event's title, date and
> location. It's told not to name anyone, not to guess anyone's nationality
> or immigration status, and never to invent attendance numbers."

While it runs, mention that the three consented photos are what it can see.

When it lands, read the headline out.

### 5. The human stays in charge (30 seconds)

> "It's a draft, and it's labelled as one. Nothing is published automatically."

Edit one sentence in the text so they see it's editable. Then click
**Publish to public page**.

### 6. The public page (30 seconds)

Switch to the **incognito window** and refresh.

> "No account, no login, no session. Anyone can read this."

Open the post.

> "Three photos. The one without consent isn't here, and it never was."

Scroll to the bottom.

> "And we tell the reader plainly that AI drafted it and a person reviewed it."

### 7. Land it (15 seconds)

> "Photos in, a publishable write-up out, in about thirty seconds instead of
> half an evening. And the person who said no is still a no, all the way
> through."

---

## If something breaks

| What happens | What to do |
| --- | --- |
| Regenerate is slow or errors | The seeded draft is still on screen. Say "the API is having a moment, here's the draft it produced earlier" and carry on to publishing. Nothing is lost, by design. |
| Photos don't load | The Supabase bucket has gone private. Check one URL in incognito. Nothing to fix live; keep going with the draft text. |
| Public page shows nothing | You're logged in on that window. Use a genuinely private window. |
| Public page 404s on the post | It isn't published. Go back to the Blog tab and click Publish. |

---

## Questions you'll get, and honest answers

**"Which of the nonprofit's stated pain points does this solve?"**

Neither, directly, and say so. It solves the manual write-up work that
happens after every event across four channels. Don't oversell it as the
core pain point, because your course-progression work is the stronger answer
there and a judge who catches the stretch will discount both.

**"What if someone withdraws consent after it's published?"**

The operator unpublishes. Consent is stored per photo at upload time rather
than looked up live, deliberately, so a withdrawal is a human decision
rather than a page silently changing. Worth saying you chose that on
purpose.

**"Does the AI make things up?"**

It's told not to state anything the photos don't show, and not to invent
numbers or quotes. It's still a language model, which is exactly why nothing
publishes without an operator reading it first.

**"Is this actually running or is it a mockup?"**

It's real. You just watched it call the model. The database, the consent
filter and the public route are all real too, and there are 73 tests over
them.

**"What about the other people in the photo, not just the uploader?"**

Two separate columns. `consent_ok` is the uploader agreeing to appear;
`subject_consent_attested` is them confirming everyone in the frame agreed.
A photo needs both. We deliberately did not do face recognition to enforce
it — running that over migrant workers to protect their privacy would be a
worse cure than the disease.

**"Can someone change their mind?"**

Yes. The consent toggle on the event flips it, and photos they uploaded
become unusable immediately. It can't retract someone else's photo that
happens to include them — that needs the operator, who can exclude any
photo at any time.
