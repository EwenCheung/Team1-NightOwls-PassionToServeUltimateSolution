CREATE TABLE public.operators (
    operator_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name        TEXT NOT NULL,
    cbd         TEXT,
    picture     TEXT,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    email       TEXT UNIQUE
);

CREATE TABLE public.beneficiaries (
    beneficiary_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name           TEXT,
    email          TEXT UNIQUE NOT NULL,
    telegram       TEXT,
    picture        TEXT,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.events (
    event_id        INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    operator_id     INTEGER NOT NULL,
    title           VARCHAR(40) NOT NULL,
    subheader       TEXT,
    description     TEXT NOT NULL,
    location        VARCHAR(40),
    start_ts        TIMESTAMP WITH TIME ZONE NOT NULL,
    end_ts          TIMESTAMP WITH TIME ZONE NOT NULL,
    poster          TEXT,
    max_signups     INTEGER,
    num_signups     INTEGER DEFAULT 0,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    num_favourites  INTEGER DEFAULT 0,
    signup_link     TEXT,
    form_id         TEXT,
    CONSTRAINT events_operator_id_fkey FOREIGN KEY (operator_id) REFERENCES public.operators (operator_id) ON DELETE CASCADE
);

CREATE INDEX idx_events_operator_id ON public.events (operator_id);

CREATE TYPE announcement_type_enum AS ENUM ('cancelled', 'rescheduled', 'new_event', 'update');
CREATE TABLE public.announcements (
    announcement_id   INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    operator_id       INTEGER NOT NULL,
    title             VARCHAR(30) NOT NULL,
    description       VARCHAR(250) NOT NULL,
    type              announcement_type_enum NOT NULL,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    event_id          INTEGER,
    audience          TEXT,
    CONSTRAINT announcements_operator_id_fkey FOREIGN KEY (operator_id) REFERENCES public.operators (operator_id) ON DELETE CASCADE,
    CONSTRAINT announcements_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events (event_id) ON DELETE CASCADE
);
CREATE INDEX idx_announcements_operator_id ON public.announcements (operator_id);

CREATE TABLE public.favourites (
    beneficiary_id INTEGER,
    event_id       INTEGER,
    favourited_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT favourites_pkey PRIMARY KEY (beneficiary_id, event_id),
    CONSTRAINT favourites_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events (event_id) ON DELETE CASCADE,
    CONSTRAINT favourites_beneficiary_id_fkey FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE
);
CREATE INDEX idx_favourites_event_id ON public.favourites (event_id);

CREATE TABLE public.follows (
    beneficiary_id INTEGER,
    operator_id    INTEGER,
    followed_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT follows_pkey PRIMARY KEY (beneficiary_id, operator_id),
    CONSTRAINT follows_beneficiary_id_fkey FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT follows_operator_id_fkey FOREIGN KEY (operator_id) REFERENCES public.operators (operator_id) ON DELETE CASCADE
);
CREATE INDEX idx_follows_operator_id ON public.follows (operator_id);

CREATE TABLE public.registrations (
    beneficiary_id     INTEGER,
    event_id           INTEGER,
    registered_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    present            BOOLEAN DEFAULT false,
    attendance_updated TIMESTAMP,
    response_id        TEXT,
    CONSTRAINT registrations_pkey PRIMARY KEY (beneficiary_id, event_id),
    CONSTRAINT registrations_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events (event_id) ON DELETE CASCADE,
    CONSTRAINT registrations_beneficiary_id_fkey FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE
);
CREATE INDEX idx_registrations_event_id ON public.registrations (event_id);

CREATE TABLE public.operator_calendar (
    calendar_event_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    operator_id       INTEGER NOT NULL,
    title             TEXT NOT NULL,
    location          TEXT,
    description       TEXT,
    start_ts          TIMESTAMP WITH TIME ZONE NOT NULL,
    end_ts            TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT fk_operator_id FOREIGN KEY (operator_id) REFERENCES public.operators (operator_id) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE public.session (
    sid    VARCHAR PRIMARY KEY,
    sess   JSON NOT NULL,
    expire TIMESTAMP NOT NULL
);

CREATE INDEX IDX_session_expire ON public.session (expire);
