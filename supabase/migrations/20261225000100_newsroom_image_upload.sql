BEGIN;

DROP POLICY IF EXISTS
    "Active newsroom users upload own images"
ON storage.objects;

CREATE POLICY
    "Active newsroom users upload own images"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'news-images'
    AND public.nb_account_is_active()
    AND public.current_user_role()
        IN ('admin', 'editor', 'journalist')
    AND (storage.foldername(name))[1]
        = auth.uid()::text
    AND lower(storage.extension(name))
        IN ('jpg', 'jpeg', 'png', 'webp')
);

DROP POLICY IF EXISTS
    "Approved journalists upload own images"
ON storage.objects;

COMMIT;
