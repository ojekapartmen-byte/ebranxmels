
-- Add attachments column to task_comments
ALTER TABLE public.task_comments 
ADD COLUMN attachments jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Storage RLS: allow authenticated users to upload to comment-attachments/ in task-files bucket
CREATE POLICY "Authenticated users can upload comment attachments"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'task-files' 
  AND (storage.foldername(name))[1] = 'comment-attachments'
);

-- Allow authenticated users to read comment attachments
CREATE POLICY "Anyone can read comment attachments"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'task-files' 
  AND (storage.foldername(name))[1] = 'comment-attachments'
);
