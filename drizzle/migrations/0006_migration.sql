ALTER TABLE public.mi_settings
  ADD COLUMN IF NOT EXISTS outreach_mode text NOT NULL DEFAULT 'manual'
  CHECK (outreach_mode IN ('manual', 'automatic'));

ALTER TABLE public.mi_leads
  ADD COLUMN IF NOT EXISTS review_sent_at timestamptz;