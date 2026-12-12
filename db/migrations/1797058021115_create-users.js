/**
 * public.users — one row per Supabase auth user, created by trigger.
 *
 * - id mirrors auth.users.id (cascade delete with the auth user).
 * - username: optional until chosen, unique case-insensitively, 3–30 of [A-Za-z0-9_].
 * - timezone: IANA name, default 'UTC', checked against pg_timezone_names.
 * - RLS: a member reads and updates only their own row, and only profile columns.
 */

/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    -- Shared: keep updated_at current on any table that has it.
    create or replace function public.set_updated_at()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      new.updated_at := now();
      return new;
    end;
    $$;

    create table public.users (
      id                    uuid primary key references auth.users (id) on delete cascade,
      username              text,
      display_name          text,
      bio                   text,
      avatar_path           text,
      motivation_image_path text,
      timezone              text not null default 'UTC',
      welcome_sent_at       timestamptz,
      created_at            timestamptz not null default now(),
      updated_at            timestamptz not null default now(),

      constraint ck_users_username_format
        check (username is null or username ~ '^[A-Za-z0-9_]{3,30}$'),
      constraint ck_users_display_name_length
        check (display_name is null or char_length(display_name) between 1 and 60),
      constraint ck_users_bio_length
        check (bio is null or char_length(bio) <= 280)
    );

    create unique index uq_users_username_lower on public.users (lower(username));

    create trigger trg_users_set_updated_at
      before update on public.users
      for each row execute function public.set_updated_at();

    -- A CHECK constraint cannot query pg_timezone_names, so validate with a trigger.
    create or replace function public.check_user_timezone()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
        raise exception 'Unknown time zone: %', new.timezone using errcode = '22023';
      end if;
      return new;
    end;
    $$;

    create trigger trg_users_check_timezone
      before insert or update of timezone on public.users
      for each row execute function public.check_user_timezone();

    -- Create the public.users row when someone signs up (password or Google).
    -- Reads optional raw_user_meta_data: username, display_name / full_name / name, timezone.
    -- A missing, invalid or already-taken username is stored as null; the app then asks
    -- the member to pick one before reaching Home. A bad timezone falls back to UTC.
    create or replace function public.handle_new_auth_user()
    returns trigger
    language plpgsql
    security definer
    set search_path = ''
    as $$
    declare
      meta  jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
      uname text  := nullif(trim(meta ->> 'username'), '');
      dname text  := nullif(trim(coalesce(meta ->> 'display_name', meta ->> 'full_name', meta ->> 'name')), '');
      tz    text  := nullif(trim(meta ->> 'timezone'), '');
    begin
      if uname is not null and (
        uname !~ '^[A-Za-z0-9_]{3,30}$'
        or exists (select 1 from public.users u where lower(u.username) = lower(uname))
      ) then
        uname := null;
      end if;

      if tz is null or not exists (select 1 from pg_catalog.pg_timezone_names where name = tz) then
        tz := 'UTC';
      end if;

      insert into public.users (id, username, display_name, timezone)
      values (new.id, uname, left(dname, 60), tz)
      on conflict (id) do nothing;

      return new;
    end;
    $$;

    revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.handle_new_auth_user();

    -- Row level security: own row only.
    alter table public.users enable row level security;

    create policy users_select_own on public.users
      for select to authenticated
      using ((select auth.uid()) = id);

    create policy users_update_own on public.users
      for update to authenticated
      using ((select auth.uid()) = id)
      with check ((select auth.uid()) = id);

    -- Column privileges: members may edit profile fields only, never id or welcome_sent_at.
    -- Rows are inserted by the trigger and deleted with the auth user.
    revoke all on public.users from anon, authenticated;
    grant select on public.users to authenticated;
    grant update (username, display_name, bio, avatar_path, motivation_image_path, timezone)
      on public.users to authenticated;
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    drop trigger if exists on_auth_user_created on auth.users;
    drop function if exists public.handle_new_auth_user();
    drop table if exists public.users;
    drop function if exists public.check_user_timezone();
    drop function if exists public.set_updated_at();
  `);
};
