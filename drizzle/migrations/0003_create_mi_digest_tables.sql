CREATE TABLE public.mi_digest_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger text NOT NULL,
  status text NOT NULL DEFAULT 'running',
  recipient text NOT NULL,
  candidates_reviewed integer NOT NULL DEFAULT 0,
  prospects_sent integer NOT NULL DEFAULT 0,
  error text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX mi_digest_runs_started_at_idx ON public.mi_digest_runs (started_at DESC);
GRANT ALL ON public.mi_digest_runs TO service_role;
ALTER TABLE public.mi_digest_runs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.mi_digest_prospects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.mi_digest_runs(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  normalized_name text NOT NULL UNIQUE,
  normalized_domain text,
  country text NOT NULL,
  website text,
  contact_email text,
  contact_phone text,
  source_url text,
  source_title text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mi_digest_prospects_run_id_idx ON public.mi_digest_prospects (run_id);
CREATE INDEX mi_digest_prospects_domain_idx ON public.mi_digest_prospects (normalized_domain);
GRANT ALL ON public.mi_digest_prospects TO service_role;
ALTER TABLE public.mi_digest_prospects ENABLE ROW LEVEL SECURITY;