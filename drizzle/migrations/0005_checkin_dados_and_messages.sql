ALTER TABLE public.appointment ADD COLUMN checkin_dados jsonb NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.appointment
SET checkin_dados = jsonb_strip_nulls(jsonb_build_object(
  'document', guest_document,
  'arrival_time', arrival_time,
  'vehicle_plate', vehicle_plate,
  'vehicle_declined', vehicle_declined
))
WHERE guest_document IS NOT NULL OR arrival_time IS NOT NULL OR vehicle_plate IS NOT NULL OR vehicle_declined;

CREATE TABLE public.checkin_message (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.appointment(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.company(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX checkin_message_appointment_idx ON public.checkin_message (appointment_id, created_at);
CREATE INDEX checkin_message_company_idx ON public.checkin_message (company_id);

GRANT SELECT ON public.checkin_message TO authenticated;
GRANT ALL ON public.checkin_message TO service_role;
ALTER TABLE public.checkin_message ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team reads checkin messages" ON public.checkin_message
  FOR SELECT TO authenticated USING (public.has_company_access(company_id));