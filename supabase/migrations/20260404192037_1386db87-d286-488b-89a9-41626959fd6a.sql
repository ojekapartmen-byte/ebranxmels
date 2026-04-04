
-- Create storage bucket for library media
INSERT INTO storage.buckets (id, name, public)
VALUES ('library-media', 'library-media', true);

-- Allow public read access
CREATE POLICY "Library media is publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'library-media');

-- Users can upload to their own folder
CREATE POLICY "Users can upload own library media"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'library-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Users can update their own files
CREATE POLICY "Users can update own library media"
ON storage.objects FOR UPDATE
USING (bucket_id = 'library-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Users can delete their own files
CREATE POLICY "Users can delete own library media"
ON storage.objects FOR DELETE
USING (bucket_id = 'library-media' AND auth.uid()::text = (storage.foldername(name))[1]);
