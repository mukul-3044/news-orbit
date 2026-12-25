BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DROP POLICY IF EXISTS
    "Admins can upload news images"
    ON storage.objects;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename = 'objects'
          AND policyname =
              'Active newsroom users upload own images'
          AND cmd = 'INSERT'
    ) THEN
        RAISE EXCEPTION
            'Required newsroom upload policy missing';
    END IF;
END;
$$;

COMMIT;
