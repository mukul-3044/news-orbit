BEGIN;

CREATE TABLE IF NOT EXISTS public.journalist_permissions (
    user_id uuid PRIMARY KEY
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    author_id uuid NOT NULL
        REFERENCES public.authors(id),
    can_publish boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.journalist_permissions
ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.journalist_permissions TO authenticated;

REVOKE ALL ON public.journalist_permissions FROM anon;

CREATE OR REPLACE FUNCTION public.nb_account_is_active()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM auth.users u
        WHERE u.id = auth.uid()
          AND u.deleted_at IS NULL
          AND (
              u.banned_until IS NULL
              OR u.banned_until <= now()
          )
    );
$$;

REVOKE ALL ON FUNCTION public.nb_account_is_active()
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.nb_account_is_active()
TO authenticated;

DROP POLICY IF EXISTS "Admin manage journalist permissions"
ON public.journalist_permissions;

CREATE POLICY "Admin manage journalist permissions"
ON public.journalist_permissions
FOR ALL TO authenticated
USING (public.current_user_role() = 'admin')
WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Journalist read own permissions"
ON public.journalist_permissions;

CREATE POLICY "Journalist read own permissions"
ON public.journalist_permissions
FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Active accounts manage journalist permissions"
ON public.journalist_permissions;

CREATE POLICY "Active accounts manage journalist permissions"
ON public.journalist_permissions
AS RESTRICTIVE
FOR ALL TO authenticated
USING (public.nb_account_is_active())
WITH CHECK (public.nb_account_is_active());

CREATE OR REPLACE FUNCTION public.nb_journalist_can_publish()
RETURNS boolean
LANGUAGE sql STABLE
SET search_path = ''
AS $$
    SELECT public.nb_account_is_active()
      AND COALESCE(
          public.current_user_role() = 'journalist',
          false
      )
      AND EXISTS (
          SELECT 1
          FROM public.journalist_permissions jp
          JOIN public.authors a ON a.id = jp.author_id
          WHERE jp.user_id = auth.uid()
            AND jp.can_publish = true
            AND a.is_active = true
      );
$$;

REVOKE ALL ON FUNCTION public.nb_journalist_can_publish()
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.nb_journalist_can_publish()
TO authenticated;

DROP POLICY IF EXISTS "Approved journalists publish own news"
ON public.stories;

CREATE POLICY "Approved journalists publish own news"
ON public.stories
FOR INSERT TO authenticated
WITH CHECK (
    public.nb_journalist_can_publish()
    AND author_id = auth.uid()
    AND status = 'published'
    AND is_sponsored = false
    AND is_breaking = false
    AND editor_id IS NULL
);

DROP POLICY IF EXISTS "Approved journalists edit own news"
ON public.stories;

CREATE POLICY "Approved journalists edit own news"
ON public.stories
FOR UPDATE TO authenticated
USING (
    public.nb_journalist_can_publish()
    AND author_id = auth.uid()
    AND status = 'published'
    AND is_sponsored = false
)
WITH CHECK (
    public.nb_journalist_can_publish()
    AND author_id = auth.uid()
    AND status = 'published'
    AND is_sponsored = false
);

DROP POLICY IF EXISTS "Active accounts insert stories"
ON public.stories;

CREATE POLICY "Active accounts insert stories"
ON public.stories AS RESTRICTIVE
FOR INSERT TO authenticated
WITH CHECK (public.nb_account_is_active());

DROP POLICY IF EXISTS "Active accounts update stories"
ON public.stories;

CREATE POLICY "Active accounts update stories"
ON public.stories AS RESTRICTIVE
FOR UPDATE TO authenticated
USING (public.nb_account_is_active())
WITH CHECK (public.nb_account_is_active());

DROP POLICY IF EXISTS "Active accounts delete stories"
ON public.stories;

CREATE POLICY "Active accounts delete stories"
ON public.stories AS RESTRICTIVE
FOR DELETE TO authenticated
USING (public.nb_account_is_active());

CREATE OR REPLACE FUNCTION public.nb_guard_journalist_story()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF public.current_user_role()
       IS DISTINCT FROM 'journalist' THEN
        RETURN NEW;
    END IF;

    IF NEW.author_id IS DISTINCT FROM auth.uid()
       OR NEW.is_sponsored
       OR NEW.sponsor_name IS NOT NULL
       OR NEW.sponsor_url IS NOT NULL THEN
        RAISE EXCEPTION 'Unauthorized story fields'
        USING ERRCODE = '42501';
    END IF;

    IF TG_OP = 'INSERT' THEN

        IF NEW.is_breaking OR NEW.editor_id IS NOT NULL THEN
            RAISE EXCEPTION 'Restricted editorial fields'
            USING ERRCODE = '42501';
        END IF;

        IF NEW.status = 'published' THEN
            IF NOT public.nb_journalist_can_publish() THEN
                RAISE EXCEPTION 'Publishing not authorized'
                USING ERRCODE = '42501';
            END IF;

            NEW.published_at := now();
        ELSE
            NEW.published_at := NULL;
        END IF;

        NEW.created_at := now();
        NEW.updated_at := now();

    ELSE

        IF OLD.author_id IS DISTINCT FROM auth.uid()
           OR OLD.is_sponsored THEN
            RAISE EXCEPTION 'Cannot edit this story'
            USING ERRCODE = '42501';
        END IF;

        IF (
            to_jsonb(NEW) - ARRAY[
                'title_bn','title_en',
                'excerpt_bn','excerpt_en',
                'body_bn','body_en',
                'category','image_url',
                'byline_author_id','updated_at','status'
            ]
        ) IS DISTINCT FROM (
            to_jsonb(OLD) - ARRAY[
                'title_bn','title_en',
                'excerpt_bn','excerpt_en',
                'body_bn','body_en',
                'category','image_url',
                'byline_author_id','updated_at','status'
            ]
        ) THEN
            RAISE EXCEPTION 'Restricted fields cannot be changed'
            USING ERRCODE = '42501';
        END IF;

        IF OLD.status = 'published'
           AND NEW.status <> 'published' THEN
            RAISE EXCEPTION 'Cannot unpublish story'
            USING ERRCODE = '42501';
        END IF;

    END IF;

    IF NEW.status = 'published' THEN
        IF NOT EXISTS (
            SELECT 1
            FROM public.journalist_permissions jp
            JOIN public.authors a ON a.id = jp.author_id
            WHERE jp.user_id = auth.uid()
              AND jp.can_publish = true
              AND jp.author_id = NEW.byline_author_id
              AND a.is_active = true
        ) THEN
            RAISE EXCEPTION 'Unauthorized byline author'
            USING ERRCODE = '42501';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS nb_guard_journalist_story
ON public.stories;

CREATE TRIGGER nb_guard_journalist_story
BEFORE INSERT OR UPDATE ON public.stories
FOR EACH ROW
EXECUTE FUNCTION public.nb_guard_journalist_story();

DROP POLICY IF EXISTS "Approved journalists upload own images"
ON storage.objects;

CREATE POLICY "Approved journalists upload own images"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'news-images'
    AND public.nb_journalist_can_publish()
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND lower(storage.extension(name))
        IN ('jpg','jpeg','png','webp')
);

CREATE OR REPLACE FUNCTION public.nb_revoke_journalist_on_role_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF OLD.role IS DISTINCT FROM NEW.role THEN
        UPDATE public.journalist_permissions
        SET can_publish = false
        WHERE user_id = NEW.id;
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION
public.nb_revoke_journalist_on_role_change()
FROM PUBLIC;

DROP TRIGGER IF EXISTS nb_revoke_journalist_role_change
ON public.profiles;

CREATE TRIGGER nb_revoke_journalist_role_change
AFTER UPDATE OF role ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.nb_revoke_journalist_on_role_change();

COMMIT;
