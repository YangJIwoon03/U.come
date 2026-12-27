-- Give ONLY the server-side service_role the Data API permissions
-- needed by study-api. Modern Supabase projects do not automatically grant
-- Data API access to newly created tables (May 2026 default change).
-- RLS remains enabled; there are NO anon grants to private user data.
-- This migration is additive and never deletes or modifies user records.

GRANT USAGE ON SCHEMA public TO service_role;

-- Name registration/login, reading and versioned saving of profile snapshots.
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.app_users, public.user_snapshots TO service_role;

-- Public instructional material, requested through the server-side API.
GRANT SELECT
  ON TABLE
    public.collocation_words,
    public.collocation_phrases,
    public.collocation_connections,
    public.collocation_definitions,
    public.collocation_examples
  TO service_role;

GRANT EXECUTE ON FUNCTION public.epl_register_user(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.epl_save_profile(uuid,bigint,jsonb) TO service_role;
