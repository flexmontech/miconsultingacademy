GRANT SELECT, INSERT, UPDATE, DELETE ON public.mi_leads TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mi_lead_activities TO anon;
GRANT SELECT, INSERT ON public.mi_search_sessions TO anon;
GRANT SELECT ON public.mi_settings TO anon;

CREATE POLICY "demo_open_mi_leads_all"
  ON public.mi_leads
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "demo_open_mi_lead_activities_all"
  ON public.mi_lead_activities
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "demo_open_mi_search_sessions_select"
  ON public.mi_search_sessions
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "demo_open_mi_search_sessions_insert"
  ON public.mi_search_sessions
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "demo_open_mi_settings_select"
  ON public.mi_settings
  FOR SELECT
  TO anon
  USING (true);