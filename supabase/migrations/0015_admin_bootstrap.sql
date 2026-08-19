-- Stage 8 / 0015 — bootstrap the initial super admin.
--
-- The admin panel gates on Supabase Auth plus profiles.role, so the store needs
-- one real auth user before anyone can sign in and manage the catalogue.
--
-- pgcrypto lives in the `extensions` schema on every Supabase project, so the
-- password is hashed by the database itself and only the bcrypt digest is ever
-- stored. Change the password from the dashboard once you have signed in.
--
-- Re-running is safe: an existing account is updated rather than duplicated.

do $$
declare
  v_email text := 'batterybookingproject@gmail.com';
  v_pass  text := 'bbproject';
  v_hash  text;
  v_id    uuid;
begin
  v_hash := extensions.crypt(v_pass, extensions.gen_salt('bf'));

  select id into v_id from auth.users where email = v_email;

  if v_id is null then
    v_id := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      v_email, v_hash, now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Store Admin"}'::jsonb,
      '', '', '', ''
    );

    -- GoTrue refuses to authenticate a user with no matching identity row.
    insert into auth.identities (
      id, user_id, identity_data, provider, provider_id,
      last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), v_id,
      jsonb_build_object('sub', v_id::text, 'email', v_email),
      'email', v_id::text, now(), now(), now()
    );
  else
    update auth.users
       set encrypted_password = v_hash,
           email_confirmed_at = coalesce(email_confirmed_at, now()),
           updated_at         = now()
     where id = v_id;
  end if;

  -- on_auth_user_created already creates the profile; this covers an account
  -- that somehow predates the trigger.
  insert into public.profiles (id, full_name)
  values (v_id, 'Store Admin')
  on conflict (id) do nothing;

  -- auth.uid() is null in a migration, so guard_profile_privileges permits this.
  update public.profiles
     set role = 'super_admin', status = 'active'
   where id = v_id;
end $$;
