UPDATE public.admin_credentials
SET password = extensions.crypt('TROQUE-ESTA-SENHA-ANTES-DE-USAR', extensions.gen_salt('bf')),
    updated_at = now()
WHERE id = 1;