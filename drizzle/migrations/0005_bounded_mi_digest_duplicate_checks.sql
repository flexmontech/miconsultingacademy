CREATE FUNCTION public.mi_digest_company_key(company_name text) RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path=public AS $$
 SELECT trim(regexp_replace(regexp_replace(regexp_replace(lower(company_name), '[^a-z0-9]+', ' ', 'g'), '\m(limited|ltd|llp|plc|inc|incorporated|llc|corp|corporation|company|co|group|holdings|uk|usa|us|the|and|of|for|services|solutions|international|global|lp)\M', '', 'g'), '\s+', ' ', 'g'));
$$;
CREATE INDEX mi_leads_digest_company_key_idx ON public.mi_leads (public.mi_digest_company_key(company_name));
CREATE INDEX mi_digest_prospects_company_key_idx ON public.mi_digest_prospects (public.mi_digest_company_key(company_name));
CREATE FUNCTION public.mi_known_digest_organisations(p_names text[], p_domains text[])
RETURNS TABLE(company_name text, domain text) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT l.company_name, coalesce(l.normalized_domain, lower(regexp_replace(split_part(regexp_replace(l.website, '^https?://', ''), '/', 1), '^www\.', '')))
 FROM public.mi_leads l WHERE public.mi_digest_company_key(l.company_name) = ANY(p_names) OR l.normalized_domain = ANY(p_domains)
 UNION
 SELECT d.company_name, d.normalized_domain FROM public.mi_digest_prospects d
 WHERE public.mi_digest_company_key(d.company_name) = ANY(p_names) OR d.normalized_domain = ANY(p_domains);
$$;
REVOKE EXECUTE ON FUNCTION public.mi_digest_company_key(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mi_digest_company_key(text) TO service_role;
REVOKE EXECUTE ON FUNCTION public.mi_known_digest_organisations(text[], text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mi_known_digest_organisations(text[], text[]) TO service_role;