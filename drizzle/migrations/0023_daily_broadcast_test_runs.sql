CREATE TABLE public.celebration_daily_test_runs (
 id uuid PRIMARY KEY,
 school_date date NOT NULL,
 requested_by uuid NOT NULL,
 status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','published','partial','failed','uncertain')),
 titles text[] NOT NULL DEFAULT '{}',
 platforms text[] NOT NULL DEFAULT '{facebook,instagram}',
 message text NOT NULL DEFAULT 'Real test in progress — do not retry.',
 post_id uuid REFERENCES public.celebration_posts(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.celebration_daily_test_runs TO authenticated;
GRANT ALL ON public.celebration_daily_test_runs TO service_role;
ALTER TABLE public.celebration_daily_test_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read daily test history" ON public.celebration_daily_test_runs FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'staff')));
CREATE INDEX celebration_daily_test_runs_created_idx ON public.celebration_daily_test_runs(created_at DESC, id);
CREATE INDEX celebration_daily_test_runs_requested_idx ON public.celebration_daily_test_runs(requested_by);
CREATE INDEX celebration_daily_test_runs_post_idx ON public.celebration_daily_test_runs(post_id);
CREATE UNIQUE INDEX celebration_daily_test_runs_one_active ON public.celebration_daily_test_runs((true)) WHERE status='processing';