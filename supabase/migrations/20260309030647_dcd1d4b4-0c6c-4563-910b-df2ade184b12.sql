
CREATE TABLE public.tracked_websites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  url text NOT NULL,
  name text NOT NULL DEFAULT '',
  ga_property_id text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.tracked_websites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own websites" ON public.tracked_websites
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own websites" ON public.tracked_websites
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own websites" ON public.tracked_websites
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own websites" ON public.tracked_websites
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
