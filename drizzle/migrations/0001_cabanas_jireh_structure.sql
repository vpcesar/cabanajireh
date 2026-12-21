ALTER TABLE public.service
  ADD COLUMN IF NOT EXISTS weekend_price numeric,
  ADD COLUMN IF NOT EXISTS photos text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS amenities text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS rules text;
ALTER TABLE public.service ALTER COLUMN duration_minutes SET DEFAULT 1440;

ALTER TABLE public.customer ADD COLUMN IF NOT EXISTS document text;
CREATE INDEX IF NOT EXISTS customer_company_phone_idx ON public.customer (company_id, phone);

ALTER TABLE public.company
  ADD COLUMN IF NOT EXISTS pix_key text,
  ADD COLUMN IF NOT EXISTS pix_holder text;
ALTER TABLE public.company ALTER COLUMN primary_color SET DEFAULT '#0891b2';
CREATE UNIQUE INDEX IF NOT EXISTS company_slug_unique ON public.company (slug) WHERE slug IS NOT NULL;

ALTER TABLE public.appointment
  ADD COLUMN IF NOT EXISTS guests integer,
  ADD COLUMN IF NOT EXISTS is_block boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS checkin_token text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
ALTER TABLE public.appointment ALTER COLUMN status SET DEFAULT 'pendente';
ALTER TABLE public.appointment ALTER COLUMN scheduled_at SET DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS appointment_checkin_token_key ON public.appointment (checkin_token);
CREATE INDEX IF NOT EXISTS appointment_company_checkin_idx ON public.appointment (company_id, check_in);
CREATE INDEX IF NOT EXISTS appointment_service_idx ON public.appointment (service_id);
CREATE INDEX IF NOT EXISTS appointment_customer_idx ON public.appointment (customer_id);

-- Senhas de fechadura e links privados: fora de qualquer consulta pública
CREATE TABLE public.accommodation_secrets (
  service_id uuid PRIMARY KEY REFERENCES public.service(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.company(id) ON DELETE CASCADE,
  lock_code text,
  ical_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX accommodation_secrets_company_idx ON public.accommodation_secrets (company_id);
REVOKE ALL ON public.accommodation_secrets FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accommodation_secrets TO authenticated;
GRANT ALL ON public.accommodation_secrets TO service_role;
ALTER TABLE public.accommodation_secrets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team reads accommodation secrets" ON public.accommodation_secrets
  FOR SELECT TO authenticated USING (public.has_company_access(company_id));
CREATE POLICY "team inserts accommodation secrets" ON public.accommodation_secrets
  FOR INSERT TO authenticated WITH CHECK (public.has_company_access(company_id));
CREATE POLICY "team updates accommodation secrets" ON public.accommodation_secrets
  FOR UPDATE TO authenticated USING (public.has_company_access(company_id)) WITH CHECK (public.has_company_access(company_id));
CREATE POLICY "team deletes accommodation secrets" ON public.accommodation_secrets
  FOR DELETE TO authenticated USING (public.has_company_access(company_id));
CREATE TRIGGER trg_accommodation_secrets_updated BEFORE UPDATE ON public.accommodation_secrets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Visitantes não leem nem gravam reservas/hóspedes diretamente
DROP POLICY IF EXISTS "public reads appointment for conflict" ON public.appointment;
DROP POLICY IF EXISTS "public creates appointment for booking" ON public.appointment;
DROP POLICY IF EXISTS "public creates customer for booking" ON public.customer;

-- Conflito de noites
CREATE OR REPLACE FUNCTION public.check_appointment_conflict()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE _conflict int;
BEGIN
  IF NEW.status::text IN ('cancelado','faltou','cancelada','nao_compareceu') THEN RETURN NEW; END IF;
  IF NEW.check_in IS NULL OR NEW.check_out IS NULL THEN RETURN NEW; END IF;
  IF NEW.check_out <= NEW.check_in THEN
    RAISE EXCEPTION 'INVALID_DATES' USING ERRCODE = 'P0001', MESSAGE = 'O check-out precisa ser depois do check-in';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(NEW.service_id::text));
  SELECT COUNT(*) INTO _conflict
  FROM public.appointment a
  WHERE a.service_id = NEW.service_id
    AND a.status::text NOT IN ('cancelado','faltou','cancelada','nao_compareceu')
    AND a.check_in IS NOT NULL AND a.check_out IS NOT NULL
    AND a.id <> NEW.id
    AND daterange(a.check_in, a.check_out, '[)') && daterange(NEW.check_in, NEW.check_out, '[)');
  IF _conflict > 0 THEN
    RAISE EXCEPTION 'ROOM_CONFLICT' USING ERRCODE = 'P0001',
      MESSAGE = 'Essa acomodação já está reservada ou bloqueada nesse período, escolha outras datas';
  END IF;
  RETURN NEW;
END; $fn$;
DROP TRIGGER IF EXISTS trg_check_appointment_conflict ON public.appointment;
CREATE TRIGGER trg_check_appointment_conflict
  BEFORE INSERT OR UPDATE OF service_id, status, check_in, check_out ON public.appointment
  FOR EACH ROW EXECUTE FUNCTION public.check_appointment_conflict();

-- Valor da estadia: noites de sexta e sábado usam a diária de fim de semana
CREATE OR REPLACE FUNCTION public.quote_stay(_service_id uuid, _check_in date, _check_out date)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $fn$
  SELECT COALESCE(SUM(
    CASE WHEN EXTRACT(DOW FROM d)::int IN (5, 6) THEN COALESCE(s.weekend_price, s.price) ELSE s.price END
  ), 0)
  FROM public.service s,
       generate_series(_check_in, _check_out - 1, interval '1 day') AS d
  WHERE s.id = _service_id;
$fn$;

-- Datas ocupadas (sem dados de hóspedes)
CREATE OR REPLACE FUNCTION public.public_booked_ranges(_slug text)
RETURNS TABLE (service_id uuid, check_in date, check_out date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $fn$
  SELECT a.service_id, a.check_in, a.check_out
  FROM public.appointment a
  JOIN public.company c ON c.id = a.company_id
  WHERE c.slug = _slug
    AND a.status::text NOT IN ('cancelado','faltou','cancelada','nao_compareceu')
    AND a.check_in IS NOT NULL AND a.check_out IS NOT NULL
    AND a.check_out >= CURRENT_DATE;
$fn$;

-- Reserva pelo site: o valor é calculado aqui, nunca enviado pelo visitante
CREATE OR REPLACE FUNCTION public.create_public_reservation(
  _slug text, _service_id uuid, _check_in date, _check_out date, _guests integer,
  _name text, _phone text, _email text DEFAULT NULL, _document text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE
  _company public.company%ROWTYPE;
  _svc public.service%ROWTYPE;
  _customer_id uuid;
  _total numeric;
  _nights int;
  _id uuid;
  _n text := btrim(COALESCE(_name, ''));
  _p text := btrim(COALESCE(_phone, ''));
BEGIN
  SELECT * INTO _company FROM public.company WHERE slug = _slug AND status_cobranca <> 'cancelado';
  IF NOT FOUND THEN RAISE EXCEPTION 'Página de reservas não encontrada' USING ERRCODE = 'P0001'; END IF;
  SELECT * INTO _svc FROM public.service WHERE id = _service_id AND company_id = _company.id AND active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Acomodação indisponível' USING ERRCODE = 'P0001'; END IF;
  IF _check_in IS NULL OR _check_out IS NULL OR _check_in < CURRENT_DATE OR _check_out <= _check_in THEN
    RAISE EXCEPTION 'Datas inválidas' USING ERRCODE = 'P0001';
  END IF;
  _nights := _check_out - _check_in;
  IF _nights > 60 THEN RAISE EXCEPTION 'Estadia máxima de 60 noites' USING ERRCODE = 'P0001'; END IF;
  IF COALESCE(_guests, 0) < 1 OR _guests > COALESCE(_svc.capacity, 20) THEN
    RAISE EXCEPTION 'Número de hóspedes acima da capacidade' USING ERRCODE = 'P0001';
  END IF;
  IF length(_n) < 2 OR length(_n) > 120 OR length(_p) < 8 OR length(_p) > 30
     OR length(COALESCE(_email, '')) > 255 OR length(COALESCE(_document, '')) > 30 THEN
    RAISE EXCEPTION 'Confira nome e WhatsApp' USING ERRCODE = 'P0001';
  END IF;

  SELECT id INTO _customer_id FROM public.customer
   WHERE company_id = _company.id AND phone = _p ORDER BY created_at LIMIT 1;
  IF _customer_id IS NULL THEN
    INSERT INTO public.customer (company_id, name, phone, email, document)
    VALUES (_company.id, _n, _p, NULLIF(btrim(COALESCE(_email, '')), ''), NULLIF(btrim(COALESCE(_document, '')), ''))
    RETURNING id INTO _customer_id;
  END IF;

  _total := public.quote_stay(_svc.id, _check_in, _check_out);

  INSERT INTO public.appointment (
    company_id, customer_id, service_id, customer_name, customer_phone, service_name,
    scheduled_at, check_in, check_out, nights, guests, price, status, source
  ) VALUES (
    _company.id, _customer_id, _svc.id, _n, _p, _svc.name,
    (_check_in::timestamp + interval '14 hours') AT TIME ZONE 'America/Sao_Paulo',
    _check_in, _check_out, _nights, _guests, _total, 'pendente', 'online'
  ) RETURNING id INTO _id;

  RETURN jsonb_build_object('id', _id, 'total', _total, 'nights', _nights, 'accommodation', _svc.name);
END; $fn$;

-- Check-in por link: nunca devolve senha de fechadura
CREATE OR REPLACE FUNCTION public.get_checkin_by_token(_token text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $fn$
  SELECT jsonb_build_object(
    'guest_first_name', split_part(COALESCE(a.customer_name, ''), ' ', 1),
    'accommodation', a.service_name,
    'check_in', a.check_in,
    'check_out', a.check_out,
    'nights', a.nights,
    'guests', a.guests,
    'status', a.status,
    'company_name', COALESCE(c.nome_fantasia, c.name),
    'whatsapp', c.whatsapp
  )
  FROM public.appointment a JOIN public.company c ON c.id = a.company_id
  WHERE length(_token) >= 32 AND a.checkin_token = _token AND a.is_block = false;
$fn$;

GRANT EXECUTE ON FUNCTION public.quote_stay(uuid, date, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_booked_ranges(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_public_reservation(text, uuid, date, date, integer, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_checkin_by_token(text) TO anon, authenticated;

-- Fotos das acomodações: só a equipe envia e apaga
CREATE POLICY "team uploads accommodation photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'accommodation-photos' AND public.has_company_access(((storage.foldername(name))[1])::uuid));
CREATE POLICY "team deletes accommodation photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'accommodation-photos' AND public.has_company_access(((storage.foldername(name))[1])::uuid));