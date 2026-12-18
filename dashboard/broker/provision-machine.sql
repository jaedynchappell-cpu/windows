-- Trusted host-operator helper. Run with psql against the private broker database.
-- This creates an ownership record only; it does NOT provision a VM or mark it ready.
\prompt 'Exact OIDC access-token subject (sub): ' owner_subject
\prompt 'Display name for this Windows machine: ' machine_name

BEGIN;
INSERT INTO apex_users (oidc_subject)
VALUES (:'owner_subject')
ON CONFLICT (oidc_subject) DO NOTHING;

INSERT INTO apex_machines (owner_subject, name, platform, status)
VALUES (:'owner_subject', :'machine_name', 'windows-11', 'provisioning')
RETURNING id, owner_subject, name, status;
COMMIT;

-- Only trusted provisioning automation may set status='ready', after a dedicated VM,
-- persistent disk, network isolation, and authenticated stream adapter are verified.
