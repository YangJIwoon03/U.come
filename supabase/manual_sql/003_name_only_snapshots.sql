-- v1.5 name-only profile persistence. Execute AFTER 001_schema.sql and 002_collocations_seed.sql.
-- Personal progress has one authoritative JSON snapshot per user. The earlier
 -- normalized progress tables are reserved for later analytics/migration and
-- are deliberately not written by v1.5.
CREATE TABLE IF NOT EXISTS public.user_snapshots (
    user_id uuid PRIMARY KEY REFERENCES public.app_users(id) ON DELETE CASCADE,
    revision bigint NOT NULL DEFAULT 1 CHECK (revision >= 1),
    profile jsonb NOT NULL CHECK (jsonb_typeof(profile) = 'object'),
    updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_snapshots ENABLE ROW LEVEL SECURITY;
-- NO anon/authenticated grants or policies for private user_snapshots.

CREATE OR REPLACE FUNCTION public.epl_register_user(p_display_name text)
RETURNS TABLE(user_id uuid, profile jsonb, revision bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_id uuid; v_name text; v_profile jsonb;
BEGIN
    v_name := regexp_replace(btrim(p_display_name), '[[:space:]]+', ' ', 'g');
    IF v_name IS NULL OR char_length(v_name) NOT BETWEEN 1 AND 60 THEN
        RAISE EXCEPTION 'invalid_name' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.app_users(display_name) VALUES (v_name) RETURNING id INTO v_id;
    v_profile := jsonb_build_object(
      'id', v_id::text, 'displayName', v_name,
      'currentSession', 1, 'assignments', '{}'::jsonb,
      'completedSentenceIds', '[]'::jsonb,
      'reviewedKeys', '[]'::jsonb,
      'starredSentenceIds', '[]'::jsonb,
      'starredCollocationPhrases', '[]'::jsonb
    );
    INSERT INTO public.user_snapshots(user_id,profile) VALUES(v_id,v_profile);
    RETURN QUERY SELECT v_id, v_profile, 1::bigint;
END $$;

CREATE OR REPLACE FUNCTION public.epl_save_profile(
  p_user_id uuid, p_expected_revision bigint, p_profile jsonb
)
RETURNS TABLE(profile jsonb, revision bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    IF p_profile IS NULL OR jsonb_typeof(p_profile) <> 'object'
       OR p_profile->>'id' IS DISTINCT FROM p_user_id::text
       OR (p_profile->>'currentSession')::int NOT BETWEEN 1 AND 100000
       OR jsonb_typeof(p_profile->'assignments') IS DISTINCT FROM 'object'
       OR jsonb_typeof(p_profile->'completedSentenceIds') IS DISTINCT FROM 'array'
       OR jsonb_typeof(p_profile->'reviewedKeys') IS DISTINCT FROM 'array'
       OR jsonb_typeof(p_profile->'starredSentenceIds') IS DISTINCT FROM 'array'
       OR jsonb_typeof(p_profile->'starredCollocationPhrases') IS DISTINCT FROM 'array'
    THEN RAISE EXCEPTION 'invalid_profile' USING ERRCODE = '22023'; END IF;
    RETURN QUERY UPDATE public.user_snapshots AS s
      SET profile = p_profile, revision = s.revision+1, updated_at = now()
      WHERE s.user_id = p_user_id AND s.revision = p_expected_revision
      RETURNING s.profile,s.revision;
    IF NOT FOUND THEN
       RAISE EXCEPTION 'revision_conflict' USING ERRCODE = '40001';
    END IF;
END $$;

-- These functions are intended for the Edge Function's service role only.
REVOKE ALL ON FUNCTION public.epl_register_user(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.epl_save_profile(uuid,bigint,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.epl_register_user(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.epl_save_profile(uuid,bigint,jsonb) TO service_role;
