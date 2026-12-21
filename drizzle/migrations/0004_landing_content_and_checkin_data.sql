ALTER TABLE public.company ADD COLUMN IF NOT EXISTS landing jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.appointment
  ADD COLUMN IF NOT EXISTS guest_document text,
  ADD COLUMN IF NOT EXISTS arrival_time text,
  ADD COLUMN IF NOT EXISTS vehicle_plate text,
  ADD COLUMN IF NOT EXISTS vehicle_declined boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS checkin_completed_at timestamptz;

COMMENT ON COLUMN public.accommodation_secrets.ical_url IS 'DEPRECATED: o calendário é 100% interno; sem sincronização iCal';