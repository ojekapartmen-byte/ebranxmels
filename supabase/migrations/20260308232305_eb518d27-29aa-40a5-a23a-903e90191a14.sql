CREATE TABLE public.report_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid REFERENCES public.reports(id) ON DELETE CASCADE NOT NULL,
  slide_index integer NOT NULL,
  slide_type text NOT NULL DEFAULT 'content',
  title text NOT NULL DEFAULT '',
  content jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.report_slides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage slides" ON public.report_slides FOR ALL
  TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can view slides" ON public.report_slides FOR SELECT
  TO authenticated USING (true);