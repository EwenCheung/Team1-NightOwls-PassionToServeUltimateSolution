-- ============================================================
-- Volunteer task interest — replaces first-come self-claiming.
--
-- Volunteers no longer assign themselves work. They register interest in an
-- unassigned task; the operator decides who actually gets it. See
-- docs/feature/volunteer-task-interest/PLAN.md for why this replaced claiming.
--
-- Safe to re-run.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.task_interests (
    task_id      INTEGER NOT NULL,
    volunteer_id INTEGER NOT NULL,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    -- One row per volunteer per task: interest is a binary "I'd like this",
    -- not a quantity, so the PK is the whole uniqueness rule.
    CONSTRAINT task_interests_pkey PRIMARY KEY (task_id, volunteer_id),
    CONSTRAINT task_interests_task_fkey
        FOREIGN KEY (task_id)      REFERENCES public.event_tasks (task_id)   ON DELETE CASCADE,
    CONSTRAINT task_interests_volunteer_fkey
        FOREIGN KEY (volunteer_id) REFERENCES public.volunteers (volunteer_id) ON DELETE CASCADE
);

-- Read path is "who wants this task" (operator board, per task) far more often
-- than "what did this volunteer want", but withdrawing interest and rendering
-- the volunteer's own board both need the second direction.
CREATE INDEX IF NOT EXISTS idx_task_interests_task_id      ON public.task_interests (task_id);
CREATE INDEX IF NOT EXISTS idx_task_interests_volunteer_id ON public.task_interests (volunteer_id);
