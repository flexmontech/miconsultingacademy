ALTER TABLE public.mi_digest_runs ADD COLUMN run_key text UNIQUE;
CREATE UNIQUE INDEX mi_digest_one_running_idx ON public.mi_digest_runs ((true)) WHERE status = 'running';
ALTER TABLE public.mi_digest_prospects ADD COLUMN delivery_status text NOT NULL DEFAULT 'sent';
ALTER TABLE public.mi_digest_prospects ADD COLUMN contact_source_url text;
ALTER TABLE public.mi_digest_prospects ADD COLUMN evidence jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE UNIQUE INDEX mi_digest_unique_domain_idx ON public.mi_digest_prospects(normalized_domain) WHERE normalized_domain IS NOT NULL;

CREATE FUNCTION public.mi_begin_digest(p_trigger text, p_recipient text, p_run_key text)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE new_id uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(318162026);
  UPDATE public.mi_digest_runs SET status='interrupted', finished_at=now(), error='Run did not finish; reserved prospects remain excluded to prevent repeat delivery.' WHERE status='running' AND started_at < now() - interval '20 minutes';
  IF EXISTS (SELECT 1 FROM public.mi_digest_runs WHERE status='running' OR started_at > now() - interval '5 minutes') THEN
    RETURN NULL;
  END IF;
  INSERT INTO public.mi_digest_runs(trigger, recipient, run_key)
  VALUES(p_trigger, p_recipient, p_run_key)
  ON CONFLICT(run_key) DO NOTHING RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.mi_begin_digest(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mi_begin_digest(text, text, text) TO service_role;