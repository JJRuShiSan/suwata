/**
 * Profile settings.
 *
 * - users.theme: Light, Dark, or Match my device ('system', the default). Saved on the
 *   account so it follows the member to every device.
 * - Profile photos: the private `avatars` bucket. Each member's files live under
 *   `<user_id>/…`; storage RLS lets a member read and write only their own folder, and
 *   users.avatar_path can only point inside it.
 */

/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    create type public.theme_preference as enum ('system', 'light', 'dark');

    alter table public.users
      add column theme public.theme_preference not null default 'system',
      add constraint ck_users_avatar_path
        check (avatar_path is null or avatar_path ~ ('^' || id::text || '/[A-Za-z0-9._-]{1,100}$'));

    grant update (theme) on public.users to authenticated;

    -- Profile photos: private, 2 MB, JPEG / PNG / WebP only.
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing;

    create policy avatars_select_own on storage.objects
      for select to authenticated
      using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
    create policy avatars_insert_own on storage.objects
      for insert to authenticated
      with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
    create policy avatars_update_own on storage.objects
      for update to authenticated
      using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
      with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
    create policy avatars_delete_own on storage.objects
      for delete to authenticated
      using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    drop policy if exists avatars_select_own on storage.objects;
    drop policy if exists avatars_insert_own on storage.objects;
    drop policy if exists avatars_update_own on storage.objects;
    drop policy if exists avatars_delete_own on storage.objects;
    -- The bucket is left in place if it still holds photos. Newer Supabase storage may
    -- refuse direct deletes (storage.protect_delete); then remove it in the dashboard.
    do $$
    begin
      delete from storage.buckets b
        where b.id = 'avatars' and not exists (select 1 from storage.objects o where o.bucket_id = b.id);
    exception when others then
      raise notice 'avatars bucket left in place: %', sqlerrm;
    end $$;

    alter table public.users drop constraint if exists ck_users_avatar_path, drop column if exists theme;
    drop type if exists public.theme_preference;
  `);
};
