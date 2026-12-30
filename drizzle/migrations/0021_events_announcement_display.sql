CREATE TABLE public.celebration_display_settings (id boolean PRIMARY KEY DEFAULT true CHECK (id), display_range text NOT NULL DEFAULT 'latest_two' CHECK (display_range IN ('latest_two','week','month','three_months','six_months','year')));
GRANT SELECT ON public.celebration_display_settings TO anon, authenticated;
GRANT UPDATE ON public.celebration_display_settings TO authenticated;
GRANT ALL ON public.celebration_display_settings TO service_role;
ALTER TABLE public.celebration_display_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public display range" ON public.celebration_display_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff update display range" ON public.celebration_display_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'staff')) WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'staff'));
INSERT INTO public.celebration_display_settings (id, display_range) VALUES (true,'latest_two');