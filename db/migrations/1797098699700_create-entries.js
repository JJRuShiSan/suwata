/**
 * public.entries — journal entries.
 *
 * - Every entry starts private. visibility = 'community' is sharing; shared_at is set
 *   exactly while it is shared (check constraint). Sharing is a change, never a copy.
 * - client_id makes create idempotent: the same (user_id, client_id) is inserted once.
 * - local_date is the member's own calendar day, computed by the app from users.timezone.
 * - Soft delete via deleted_at; rows are never deleted by members.
 * - RLS: a member reads and writes only their own entries. Reading other members'
 *   shared entries is added later, together with the Community tab and its safeguards.
 */

/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    create type public.entry_status as enum ('draft', 'published');
    create type public.entry_visibility as enum ('private', 'community');

    create table public.entries (
      id                uuid primary key default gen_random_uuid(),
      user_id           uuid not null references public.users (id) on delete cascade,
      client_id         uuid not null,
      title             text,
      body              text not null default '',
      tags              text[] not null default '{}',
      status            public.entry_status not null default 'draft',
      visibility        public.entry_visibility not null default 'private',
      allow_reflections boolean not null default true,
      local_date        date not null,
      shared_at         timestamptz,
      created_at        timestamptz not null default now(),
      updated_at        timestamptz not null default now(),
      deleted_at        timestamptz,

      constraint uq_entries_user_client unique (user_id, client_id),
      constraint ck_entries_title_length
        check (title is null or char_length(title) between 1 and 150),
      constraint ck_entries_body_length
        check (char_length(body) <= 50000),
      constraint ck_entries_tags
        check (cardinality(tags) <= 10 and array_position(tags, null) is null),
      constraint ck_entries_shared_at
        check ((visibility = 'community') = (shared_at is not null)),
      -- Only a finished entry can be shared.
      constraint ck_entries_shared_published
        check (visibility = 'private' or status = 'published')
    );

    -- My Entries and the calendar: newest day first, live rows only.
    create index ix_entries_user_local_date
      on public.entries (user_id, local_date desc, created_at desc)
      where deleted_at is null;

    create trigger trg_entries_set_updated_at
      before update on public.entries
      for each row execute function public.set_updated_at();

    -- Row level security: own rows only.
    alter table public.entries enable row level security;

    -- Soft-deleted rows stay readable to their owner here (Postgres checks an updated
    -- row against SELECT policies, so filtering them would block soft delete).
    -- Every service read filters deleted_at is null.
    create policy entries_select_own on public.entries
      for select to authenticated
      using ((select auth.uid()) = user_id);

    create policy entries_insert_own on public.entries
      for insert to authenticated
      with check ((select auth.uid()) = user_id);

    create policy entries_update_own on public.entries
      for update to authenticated
      using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);

    -- Column privileges: never id, user_id or the timestamps the database keeps.
    revoke all on public.entries from anon, authenticated;
    grant select on public.entries to authenticated;
    grant insert (user_id, client_id, title, body, tags, status, visibility, allow_reflections, local_date, shared_at)
      on public.entries to authenticated;
    grant update (title, body, tags, status, visibility, allow_reflections, local_date, shared_at, deleted_at)
      on public.entries to authenticated;
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    drop table if exists public.entries;
    drop type if exists public.entry_visibility;
    drop type if exists public.entry_status;
  `);
};
