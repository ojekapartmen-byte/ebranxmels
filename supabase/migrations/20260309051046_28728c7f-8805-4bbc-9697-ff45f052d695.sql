
-- Library entries table for storing digital accounts, credentials, notes
CREATE TABLE public.library_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'account',
  username TEXT,
  email TEXT,
  password_hint TEXT,
  url TEXT,
  notes TEXT,
  social_links JSONB DEFAULT '{}',
  extra_data JSONB DEFAULT '{}',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.library_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own library entries" ON public.library_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own library entries" ON public.library_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own library entries" ON public.library_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own library entries" ON public.library_entries FOR DELETE USING (auth.uid() = user_id);
