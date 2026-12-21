CREATE OR REPLACE FUNCTION public.quote_stay(_service_id uuid, _check_in date, _check_out date)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $fn$
  SELECT COALESCE(SUM(
    CASE WHEN EXTRACT(DOW FROM d)::int IN (5, 6, 0) THEN COALESCE(s.weekend_price, s.price) ELSE s.price END
  ), 0)
  FROM public.service s,
       generate_series(_check_in, _check_out - 1, interval '1 day') AS d
  WHERE s.id = _service_id;
$fn$;

CREATE POLICY "team reads accommodation photos" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'accommodation-photos' AND public.has_company_access(((storage.foldername(name))[1])::uuid));