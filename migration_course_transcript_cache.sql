-- Cache YouTube captions once so learner requests do not depend on YouTube
-- accepting traffic from Vercel's shared cloud IP ranges.
CREATE TABLE IF NOT EXISTS public.course_transcripts (
    course_id        INTEGER NOT NULL,
    youtube_video_id TEXT    NOT NULL,
    language         TEXT    NOT NULL DEFAULT 'en',
    segments         JSONB   NOT NULL,
    fetched_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT course_transcripts_pkey PRIMARY KEY (course_id, language),
    CONSTRAINT course_transcripts_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE,
    CONSTRAINT course_transcripts_segments_array
        CHECK (jsonb_typeof(segments) = 'array')
);
