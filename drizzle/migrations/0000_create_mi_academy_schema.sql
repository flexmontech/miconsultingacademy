CREATE TYPE public.mi_role AS ENUM ('admin', 'sales_user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.mi_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.mi_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.mi_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.mi_role) TO authenticated, service_role;

CREATE POLICY "Users can view own roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.mi_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  normalized_domain TEXT,
  country TEXT NOT NULL,
  website TEXT,
  industry TEXT NOT NULL,
  potential_opportunity TEXT,
  suggested_programme TEXT,
  ai_priority TEXT NOT NULL DEFAULT 'Medium',
  discovery_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  source_published_date TEXT,
  source_evidence TEXT,
  source_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  qualification_summary JSONB,
  sales_status TEXT NOT NULL DEFAULT 'New',
  assigned_owner TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  approved_for_followup BOOLEAN NOT NULL DEFAULT false,
  approved_by_email TEXT,
  approved_at TIMESTAMPTZ,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_mi_leads_domain ON public.mi_leads (normalized_domain) WHERE normalized_domain IS NOT NULL;
CREATE INDEX idx_mi_leads_status ON public.mi_leads (sales_status);
CREATE INDEX idx_mi_leads_created_by ON public.mi_leads (created_by);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mi_leads TO authenticated;
GRANT ALL ON public.mi_leads TO service_role;

ALTER TABLE public.mi_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated staff can view leads"
  ON public.mi_leads
  FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'sales_user')
  );

CREATE POLICY "Authenticated staff can insert leads"
  ON public.mi_leads
  FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Authenticated staff can update leads"
  ON public.mi_leads
  FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'sales_user')
  )
  WITH CHECK (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'sales_user')
  );

CREATE POLICY "Authenticated staff can delete leads"
  ON public.mi_leads
  FOR DELETE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE TABLE public.mi_lead_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES public.mi_leads(id) ON DELETE CASCADE NOT NULL,
  activity_type TEXT NOT NULL,
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  author_id UUID NOT NULL,
  author_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_mi_lead_activities_lead ON public.mi_lead_activities (lead_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mi_lead_activities TO authenticated;
GRANT ALL ON public.mi_lead_activities TO service_role;

ALTER TABLE public.mi_lead_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated staff can view activities"
  ON public.mi_lead_activities
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.mi_leads l
      WHERE l.id = lead_id
        AND (
          l.created_by = auth.uid()
          OR public.has_role(auth.uid(), 'admin')
          OR public.has_role(auth.uid(), 'sales_user')
        )
    )
  );

CREATE POLICY "Authenticated staff can insert activities"
  ON public.mi_lead_activities
  FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.mi_leads l
      WHERE l.id = lead_id
        AND (
          l.created_by = auth.uid()
          OR public.has_role(auth.uid(), 'admin')
          OR public.has_role(auth.uid(), 'sales_user')
        )
    )
  );

CREATE TABLE public.mi_search_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market TEXT NOT NULL,
  industries JSONB NOT NULL DEFAULT '[]'::jsonb,
  programmes JSONB NOT NULL DEFAULT '[]'::jsonb,
  keyword TEXT,
  max_results INTEGER NOT NULL DEFAULT 5,
  mode TEXT NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.mi_search_sessions TO authenticated;
GRANT ALL ON public.mi_search_sessions TO service_role;

ALTER TABLE public.mi_search_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated staff can view search sessions"
  ON public.mi_search_sessions
  FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'sales_user')
  );

CREATE POLICY "Authenticated staff can insert search sessions"
  ON public.mi_search_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE TABLE public.mi_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  uk_business_details TEXT,
  us_business_details TEXT,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.mi_settings TO authenticated;
GRANT ALL ON public.mi_settings TO service_role;

ALTER TABLE public.mi_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view settings"
  ON public.mi_settings
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert settings"
  ON public.mi_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update settings"
  ON public.mi_settings
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.mi_settings (id, uk_business_details, us_business_details)
VALUES ('default', '', '')
ON CONFLICT (id) DO NOTHING;