-- NewsBloomBD database security hardening
-- Restrict destructive table-level privileges.
-- Preserve normal application CRUD permissions.
-- Preserve service_role privileges pending review.

BEGIN;

REVOKE TRUNCATE ON TABLE
    public.authors,
    public.profiles,
    public.stories
FROM anon, authenticated;

REVOKE TRUNCATE ON TABLE
    public.journalist_permissions
FROM authenticated;

-- Verify effective privileges, including inheritance.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_class c
        JOIN pg_namespace n
          ON n.oid = c.relnamespace
        CROSS JOIN (
            VALUES ('anon'), ('authenticated')
        ) AS r(role_name)
        WHERE n.nspname = 'public'
          AND c.relkind IN ('r', 'p')
          AND has_table_privilege(
              r.role_name,
              c.oid,
              'TRUNCATE'
          )
    ) THEN
        RAISE EXCEPTION
            'Unexpected effective TRUNCATE privilege remains';
    END IF;
END;
$$;

COMMIT;
