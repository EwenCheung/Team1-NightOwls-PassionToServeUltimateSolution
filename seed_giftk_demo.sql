-- ============================================================
-- Demo setup: GIFTIK Distribution Day
--
-- One script that puts the whole event-blog demo in place. Supersedes
-- seed_event_photos.sql, which only did the photos and assumed the event
-- already existed and belonged to you.
--
-- Run AFTER:
--   migration_event_blog.sql
--   migration_event_photo_uploads.sql
--
-- What it does:
--   1. Creates "GIFTIK Distribution Day" as a PAST, PUBLISHED event owned by
--      YOUR operator account, so it appears in your Events list.
--   2. Signs up a beneficiary and a volunteer, both with photo consent, so
--      the upload panels actually appear for them.
--   3. Attaches the four photos, one deliberately WITHOUT consent.
--   4. Inserts a fallback recap draft, so the Blog tab is never empty even
--      with no internet.
--
-- Idempotent: safe to re-run while rehearsing. It matches on the event
-- title, so it updates in place rather than creating duplicates.
--
-- See docs/feature/event-blog/SPEC.md
-- ============================================================

DO $$
DECLARE
  -- ⬇⬇⬇  SET THIS to the operator you log in as  ⬇⬇⬇
  -- 0 is the dev-bypass operator (AUTH_DISABLED=true). If you use a real
  -- login, find yours with: SELECT operator_id, name, email FROM operators;
  my_operator_id INT := 0;

  -- Leave these NULL to auto-pick the dev-bypass beneficiary/volunteer,
  -- which is usually what you want for a demo.
  demo_beneficiary_id INT := NULL;
  demo_volunteer_id   INT := NULL;

  -- TRUE: the recap goes straight onto the public /blog page, so it works
  -- without touching the operator side at all. The Publish/Unpublish
  -- buttons still exist in the Blog tab; this just means you don't have to
  -- use them.
  --
  -- Set FALSE if you'd rather publish it live in front of an audience.
  publish_immediately BOOLEAN := TRUE;

  ev_title TEXT := 'GIFTIK Distribution Day';
  base_url TEXT := 'https://kyvhmefewirciqfaytjd.supabase.co/storage/v1/object/public/uploads/';

  target_id INT;
  hero_id   INT;
BEGIN

  -- ── 1. The operator has to exist, or nothing else makes sense ──────────
  IF NOT EXISTS (SELECT 1 FROM operators WHERE operator_id = my_operator_id) THEN
    RAISE EXCEPTION
      'No operator with operator_id %. Run: SELECT operator_id, name, email FROM operators; and set my_operator_id to yours.',
      my_operator_id;
  END IF;

  -- ── 2. The event ───────────────────────────────────────────────────────
  -- Backdated three days: the blog is a recap, and the photo upload panels
  -- only appear once an event has finished.
  SELECT event_id INTO target_id FROM events WHERE title = ev_title;

  IF target_id IS NULL THEN
    INSERT INTO events (operator_id, title, subheader, description, location,
                        start_ts, end_ts, is_published, max_signups,
                        max_volunteers, interest_tags)
    VALUES (
      my_operator_id,
      ev_title,
      'Essentials and daily goods, free to collect',
      'A morning of packing and handing out bags of daily essentials — toiletries, towels and dry goods — to workers living nearby. Volunteers packed the bags first thing, then handed them out through the morning. Everyone stayed on afterwards for food.',
      'Kranji Recreation Centre',
      NOW() - interval '3 days',
      NOW() - interval '3 days' + interval '4 hours',
      TRUE,
      120,
      15,
      ARRAY['social_activities']
    )
    RETURNING event_id INTO target_id;
  ELSE
    -- Re-run: make sure it still belongs to you and is still in the past.
    UPDATE events
    SET operator_id  = my_operator_id,
        is_published = TRUE,
        start_ts     = NOW() - interval '3 days',
        end_ts       = NOW() - interval '3 days' + interval '4 hours'
    WHERE event_id = target_id;
  END IF;

  -- ── 3. Someone to have attended it ─────────────────────────────────────
  -- Without a registration/assignment row the upload panels never appear,
  -- and the backend refuses the upload anyway. photo_consent TRUE so the
  -- uploads they make are publishable.
  -- Prefer the dev-bypass identity, because that's who you're logged in as
  -- when AUTH_DISABLED=true. Picking "the first row" instead silently
  -- assigns the event to a different person, and then the upload panel
  -- never appears for you — which looks like a broken feature rather than
  -- a seeding mistake.
  -- (See DEV_USERS in backend/helpers/requireAuth.js: beneficiary 0,
  -- volunteer 4, operator 0.)
  IF demo_beneficiary_id IS NULL THEN
    SELECT beneficiary_id INTO demo_beneficiary_id
    FROM beneficiaries WHERE beneficiary_id = 0;

    IF demo_beneficiary_id IS NULL THEN
      SELECT beneficiary_id INTO demo_beneficiary_id
      FROM beneficiaries ORDER BY beneficiary_id LIMIT 1;
    END IF;
  END IF;

  IF demo_beneficiary_id IS NOT NULL THEN
    INSERT INTO registrations (beneficiary_id, event_id, photo_consent)
    VALUES (demo_beneficiary_id, target_id, TRUE)
    ON CONFLICT (beneficiary_id, event_id)
    DO UPDATE SET photo_consent = TRUE;
    RAISE NOTICE 'Beneficiary % registered (photo consent given).', demo_beneficiary_id;
  ELSE
    RAISE WARNING 'No beneficiaries in the database — the beneficiary upload panel will not appear.';
  END IF;

  IF demo_volunteer_id IS NULL THEN
    -- volunteer_id 4 is the dev-bypass volunteer, NOT the lowest id. Picking
    -- the lowest was the bug: the assignment landed on some other volunteer
    -- and the "Add photos" button never showed up on My Shifts.
    SELECT volunteer_id INTO demo_volunteer_id
    FROM volunteers WHERE volunteer_id = 4;

    IF demo_volunteer_id IS NULL THEN
      SELECT volunteer_id INTO demo_volunteer_id
      FROM volunteers ORDER BY volunteer_id LIMIT 1;
    END IF;
  END IF;

  IF demo_volunteer_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM volunteer_assignments
                   WHERE volunteer_id = demo_volunteer_id AND event_id = target_id) THEN
      INSERT INTO volunteer_assignments (volunteer_id, event_id, status, photo_consent)
      VALUES (demo_volunteer_id, target_id, 'confirmed', TRUE);
    ELSE
      UPDATE volunteer_assignments
      SET status = 'confirmed', photo_consent = TRUE
      WHERE volunteer_id = demo_volunteer_id AND event_id = target_id;
    END IF;
    RAISE NOTICE 'Volunteer % assigned (photo consent given).', demo_volunteer_id;
  ELSE
    RAISE WARNING 'No volunteers in the database — the volunteer upload panel will not appear.';
  END IF;

  -- ── 4. The photos ──────────────────────────────────────────────────────
  DELETE FROM event_photos
  WHERE event_id = target_id AND url LIKE base_url || 'CTG_Pic%';

  -- Order matters: the first usable photo becomes the hero on the public
  -- page, so the most on-topic one goes first.
  --
  -- Two consent columns, answering different questions:
  --   consent_ok               the UPLOADER agreed to appear publicly
  --   subject_consent_attested the uploader confirmed everyone IN the photo did
  INSERT INTO event_photos (event_id, url, caption, uploader_role, uploader_id,
                            consent_ok, subject_consent_attested)
  VALUES
    (target_id, base_url || 'CTG_Pic3.jpg',
     'Everyone heading off with their bags', 'volunteer', demo_volunteer_id, TRUE, TRUE),

    (target_id, base_url || 'CTG_Pic2.jpg',
     'Handing out the packed bags', 'volunteer', demo_volunteer_id, TRUE, TRUE),

    (target_id, base_url || 'CTG_Pic4.jpg',
     'Sharing a meal after the packing was done', 'beneficiary', demo_beneficiary_id, TRUE, TRUE),

    -- ── The important row ────────────────────────────────────────────────
    -- No consent, on purpose. This is the demo's whole point made visible:
    -- the operator's picker shows it dimmed and locked, it is never included
    -- in the payload sent to OpenAI, and it never reaches the public page.
    --
    -- It's also the honest choice for this image: a close crowd shot from a
    -- different event, full of clearly identifiable faces. Exactly the photo
    -- a real organiser should have to think twice about.
    (target_id, base_url || 'CTG_Pic1.jpg',
     'Group photo at the main stage', 'beneficiary', demo_beneficiary_id, FALSE, FALSE);

  SELECT photo_id INTO hero_id
  FROM event_photos
  WHERE event_id = target_id AND url LIKE '%CTG_Pic3.jpg'
  LIMIT 1;

  -- ── 5. Fallback recap draft ────────────────────────────────────────────
  -- A SAFETY NET, not the feature. "Regenerate" in the UI still calls OpenAI
  -- for real; the model layer throws before touching the database on
  -- failure, so this draft survives on screen untouched.
  --
  -- Written to the same rules the AI prompt enforces: nobody named or
  -- described, no nationalities, no invented attendance numbers, and no use
  -- of the word "beneficiary" in public-facing copy.
  INSERT INTO event_blogs
    (event_id, operator_id, title, intro, body, closing,
     hero_photo_id, status, published_at, ai_generated, ai_model,
     edited_by_operator)
  VALUES (
    target_id,
    my_operator_id,
    'Bags packed, hands full, and a morning well spent',
    'It started early, with tables to set up and a lot of bags to move. By the time the first people arrived, everything was laid out and ready to go.',
    $json$[
      {
        "heading": "Getting everything out the door",
        "paragraphs": [
          "The bags were packed and stacked before anyone arrived, which meant the line kept moving all morning. Volunteers worked in pairs, one checking the list and one handing over, and the whole thing settled into an easy rhythm within about half an hour.",
          "Plenty of people stopped to chat on the way past. That is usually the best part of the morning, and it is the reason these mornings are worth doing in person rather than leaving things at a counter."
        ]
      },
      {
        "heading": "Bright bags and better moods",
        "paragraphs": [
          "There is something about a pink tote bag that makes people want a photo. Groups gathered outside afterwards, comparing what they had picked up and posing for pictures before heading off.",
          "A few came back to help carry things for others who were juggling more than they could manage. Nobody asked them to."
        ]
      },
      {
        "heading": "Sitting down together",
        "paragraphs": [
          "Once the last bag went out, everyone sat down on the floor for food. Paper plates, a circle on the mats, and the kind of conversation that only happens once the work is finished.",
          "It is a small thing, but it is the part most people mention afterwards."
        ]
      }
    ]$json$::jsonb,
    'We run mornings like this regularly, and we always need more hands. If you would like to help pack, hand out, or just come along and meet people, we would be glad to have you.',
    hero_id,
    CASE WHEN publish_immediately THEN 'published' ELSE 'draft' END,
    -- Must move in lockstep with status: the schema enforces that a
    -- published post has a timestamp and a draft doesn't.
    CASE WHEN publish_immediately THEN NOW() ELSE NULL END,
    TRUE,
    'seeded-fallback',
    FALSE
  )
  ON CONFLICT (event_id) DO UPDATE SET
    title         = EXCLUDED.title,
    intro         = EXCLUDED.intro,
    body          = EXCLUDED.body,
    closing       = EXCLUDED.closing,
    hero_photo_id = EXCLUDED.hero_photo_id,
    -- Re-running can promote a draft to published, but never demotes a
    -- published post back to a draft — pulling a live page down should be a
    -- deliberate act, not a side effect of re-running a seed.
    status        = CASE
                      WHEN event_blogs.status = 'published' THEN 'published'
                      ELSE EXCLUDED.status
                    END,
    published_at  = CASE
                      WHEN event_blogs.status = 'published' THEN event_blogs.published_at
                      WHEN EXCLUDED.status = 'published' THEN NOW()
                      ELSE NULL
                    END,
    updated_at    = NOW();

  RAISE NOTICE 'Done. Event % ("%") is owned by operator %, ended 3 days ago, with 4 photos (3 usable) and a draft recap.',
    target_id, ev_title, my_operator_id;

END $$;


-- ── Check ────────────────────────────────────────────────────────────────
-- Expect: 1 event, 4 photos with 3 usable, 1 draft blog.
--
--   SELECT event_id, title, operator_id, start_ts, is_published
--   FROM events WHERE title = 'GIFTIK Distribution Day';
--
--   SELECT p.photo_id, right(p.url, 12) AS photo, p.consent_ok,
--          p.subject_consent_attested,
--          (p.consent_ok AND p.subject_consent_attested
--           AND NOT p.excluded_by_operator) AS usable
--   FROM event_photos p
--   JOIN events e ON e.event_id = p.event_id
--   WHERE e.title = 'GIFTIK Distribution Day'
--   ORDER BY p.photo_id;
--
--   SELECT b.blog_id, b.status, b.title
--   FROM event_blogs b
--   JOIN events e ON e.event_id = b.event_id
--   WHERE e.title = 'GIFTIK Distribution Day';
