cat supabase/migrations/20261223000200_journalist_news_image_upload.sql-- Allow authenticated newsroom users to upload news images
-- only into their own user-id folder.

DROP POLICY IF EXISTS "NB newsroom users upload own news images"
ON storage.objects;

CREATE POLICY "NB newsroom users upload own news images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'news-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.current_user_role() IN ('admin', 'editor', 'journalist')
);
