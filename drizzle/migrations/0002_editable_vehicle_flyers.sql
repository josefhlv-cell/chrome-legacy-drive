CREATE TABLE public.vehicle_flyer_designs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120), vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE CASCADE, document jsonb NOT NULL CHECK (jsonb_typeof(document) = 'object'), created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX vehicle_flyer_designs_vehicle_idx ON public.vehicle_flyer_designs(vehicle_id);
CREATE INDEX vehicle_flyer_designs_created_idx ON public.vehicle_flyer_designs(created_at DESC, id);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.vehicle_flyer_designs TO authenticated;
GRANT ALL ON public.vehicle_flyer_designs TO service_role;
ALTER TABLE public.vehicle_flyer_designs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage vehicle flyer designs" ON public.vehicle_flyer_designs FOR ALL TO authenticated USING ((SELECT public.has_role(auth.uid(), 'admin'))) WITH CHECK ((SELECT public.has_role(auth.uid(), 'admin')));