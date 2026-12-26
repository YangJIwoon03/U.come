-- English Pattern Lab: initial schema. Apply in the Supabase SQL editor.
-- Content is readable anonymously. User progress has RLS enabled and is NOT
-- exposed by this scaffold: implement a controlled name-only API before use.
-- The app intentionally has name-only re-entry; that is not authentication.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.app_users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 60),
    normalized_name text GENERATED ALWAYS AS (
        lower(regexp_replace(btrim(display_name), '[[:space:]]+', ' ', 'g'))
    ) STORED UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.study_sessions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
    session_number integer NOT NULL CHECK (session_number >= 1),
    status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed')),
    started_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz,
    UNIQUE (user_id, session_number)
);

CREATE TABLE IF NOT EXISTS public.session_sentences (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
    session_number integer NOT NULL,
    slot smallint NOT NULL CHECK (slot BETWEEN 1 AND 5),
    sentence_id text NOT NULL,
    completed_at timestamptz,
    FOREIGN KEY (user_id,session_number)
        REFERENCES public.study_sessions(user_id,session_number) ON DELETE CASCADE,
    UNIQUE (user_id,session_number,slot),
    UNIQUE (user_id,sentence_id)
);

CREATE TABLE IF NOT EXISTS public.sentence_reviews (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
    sentence_id text NOT NULL,
    offset_sessions integer NOT NULL CHECK (offset_sessions IN (3,7,20,50)),
    review_session_number integer NOT NULL CHECK (review_session_number > 1),
    completed_at timestamptz,
    UNIQUE (user_id,sentence_id,offset_sessions)
);

CREATE TABLE IF NOT EXISTS public.collocation_words (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    lemma text NOT NULL,
    part_of_speech text NOT NULL,
    UNIQUE(lemma,part_of_speech)
);

CREATE TABLE IF NOT EXISTS public.collocation_phrases (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    phrase text NOT NULL UNIQUE,
    is_study_expression boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.collocation_connections (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_phrase_id bigint NOT NULL REFERENCES public.collocation_phrases(id) ON DELETE CASCADE,
    added_word_id bigint NOT NULL REFERENCES public.collocation_words(id),
    direction text NOT NULL CHECK (direction IN ('left','right')),
    result_phrase_id bigint NOT NULL REFERENCES public.collocation_phrases(id) ON DELETE CASCADE,
    -- No invented corpus statistics: NULL until measured and validated.
    raw_frequency integer CHECK (raw_frequency IS NULL OR raw_frequency >= 0),
    logdice double precision,
    corpus_name text,
    editorial_priority smallint CHECK (editorial_priority IS NULL OR editorial_priority >= 1),
    data_status text NOT NULL DEFAULT 'editorial_seed' CHECK (data_status IN ('editorial_seed','corpus_verified')),
    UNIQUE(source_phrase_id,added_word_id,direction,result_phrase_id)
);
CREATE INDEX IF NOT EXISTS idx_collocation_expansion
    ON public.collocation_connections(source_phrase_id,direction,editorial_priority);

CREATE TABLE IF NOT EXISTS public.collocation_definitions (
    phrase_id bigint PRIMARY KEY REFERENCES public.collocation_phrases(id) ON DELETE CASCADE,
    definition_en text NOT NULL,
    meaning_ko text NOT NULL,
    difficulty smallint CHECK (difficulty BETWEEN 0 AND 100),
    practicality smallint CHECK (practicality BETWEEN 0 AND 100),
    score_method text NOT NULL DEFAULT 'editorial_estimate_v1_not_corpus_measured',
    source_note text NOT NULL DEFAULT 'original editorial definition; not a third-party dictionary quotation'
);

CREATE TABLE IF NOT EXISTS public.collocation_examples (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    phrase_id bigint NOT NULL REFERENCES public.collocation_phrases(id) ON DELETE CASCADE,
    sentence_en text NOT NULL,
    translation_ko text,
    source_note text NOT NULL DEFAULT 'original editorial example',
    UNIQUE(phrase_id,sentence_en)
);

CREATE TABLE IF NOT EXISTS public.starred_sentences (
    user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
    sentence_id text NOT NULL,
    starred_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,sentence_id)
);
CREATE TABLE IF NOT EXISTS public.starred_collocations (
    user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
    phrase_id bigint NOT NULL REFERENCES public.collocation_phrases(id) ON DELETE CASCADE,
    starred_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,phrase_id)
);

-- RLS is enabled by default, even though the end-user login is name-only.
-- Only curated public learning content receives an anonymous read policy.
-- Progress records require a later application API (server-side / Edge Function).
DO $$ DECLARE tbl text; BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'app_users','study_sessions','session_sentences','sentence_reviews',
    'starred_sentences','starred_collocations',
    'collocation_words','collocation_phrases','collocation_connections',
    'collocation_definitions','collocation_examples'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;

CREATE POLICY words_public_read ON public.collocation_words FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY phrases_public_read ON public.collocation_phrases FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY edges_public_read ON public.collocation_connections FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY definitions_public_read ON public.collocation_definitions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY examples_public_read ON public.collocation_examples FOR SELECT TO anon, authenticated USING (true);

-- Later: provide a name-only API for app_users and progress with server-side keys;
-- do not place service_role or secret keys in the browser.
