/**
 * Safe Spaces: small private groups (at most 10 people) where members share journal
 * entries and comment on them.
 *
 * - public.safe_spaces: the group. require_approval makes members' shared entries wait
 *   for the owner's approval; the owner's own entries are approved at once.
 * - public.safe_space_members: who is in a space. Exactly one owner per space. When the
 *   owner leaves (or deletes their account), the longest-standing member becomes owner;
 *   when the last member leaves, the space is deleted. Joining is refused past 10.
 * - public.safe_space_invites: invite codes the owner hands out. Each expires (7 days by
 *   default) and can be revoked; resetting a link = revoking it and making a new one.
 * - public.safe_space_entries: an entry shared to a space (one row per space). Sharing is a
 *   link, not a copy: edits show in the space. Only a published, live entry of the author
 *   can be shared. Deleting or unpublishing the entry, or the author leaving, removes it.
 * - public.safe_space_comments: comments on a shared entry, with one level of replies.
 *   Soft delete (deleted_at, deleted_by) keeps reply threads readable; it clears the
 *   comment's text, so a removed comment can't be read by anyone.
 * - entries.mood_color_id: an optional mood of the entry's own, separate from the
 *   calendar's daily mood (public.moods). It must be one of the author's own moods.
 *
 * Writes to these tables go through the server only: members get SELECT, and RLS limits
 * it to spaces they belong to. Pending and rejected entries are visible only to their
 * author and the owner. Members' names and photos are read by the server, which returns
 * only those fields (public.users stays own-row only).
 *
 * The old Community columns on entries (visibility 'community', shared_at,
 * allow_reflections) are left in place for now; they go once the app stops using them.
 */

/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    -- Entries: an optional mood of their own, and a key the share table can point at.
    alter table public.entries
      add column mood_color_id uuid,
      add constraint uq_entries_user_id unique (user_id, id),
      -- Removing the mood from the palette clears it here; never null user_id.
      add constraint fk_entries_mood_color foreign key (user_id, mood_color_id)
        references public.mood_colors (user_id, id) on delete set null (mood_color_id);

    grant insert (mood_color_id), update (mood_color_id) on public.entries to authenticated;

    create type public.safe_space_role as enum ('owner', 'member');
    create type public.safe_space_entry_status as enum ('pending', 'approved', 'rejected');

    create table public.safe_spaces (
      id               uuid primary key default gen_random_uuid(),
      name             text not null,
      description      text,
      require_approval boolean not null default false,
      created_at       timestamptz not null default now(),
      updated_at       timestamptz not null default now(),

      constraint ck_safe_spaces_name
        check (char_length(name) between 1 and 60 and name = btrim(name)),
      constraint ck_safe_spaces_description
        check (description is null or char_length(description) between 1 and 280)
    );

    create trigger trg_safe_spaces_set_updated_at
      before update on public.safe_spaces
      for each row execute function public.set_updated_at();

    create table public.safe_space_members (
      space_id  uuid not null references public.safe_spaces (id) on delete cascade,
      user_id   uuid not null references public.users (id) on delete cascade,
      role      public.safe_space_role not null default 'member',
      joined_at timestamptz not null default now(),

      primary key (space_id, user_id)
    );

    -- Exactly one owner per space (the handover trigger keeps at least one).
    create unique index uq_safe_space_members_owner
      on public.safe_space_members (space_id) where role = 'owner';

    -- "My spaces".
    create index ix_safe_space_members_user on public.safe_space_members (user_id);

    -- A space's first member is its owner, and a space holds at most 10 people. The space
    -- row is locked first so two people joining at once can't both take the last seat
    -- (NO KEY UPDATE: it still lets foreign-key checks on the space through).
    create or replace function public.check_safe_space_member_insert()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    declare
      member_count integer;
    begin
      perform 1 from public.safe_spaces s where s.id = new.space_id for no key update;

      select count(*) into member_count
        from public.safe_space_members m where m.space_id = new.space_id;

      if member_count = 0 and new.role <> 'owner' then
        raise exception 'A safe space''s first member is its owner.'
          using errcode = '23514', constraint = 'ck_safe_space_members_first_owner';
      end if;
      if member_count >= 10 then
        raise exception 'A safe space can have at most 10 members.'
          using errcode = '23514', constraint = 'ck_safe_space_members_limit';
      end if;
      return new;
    end;
    $$;

    create trigger trg_safe_space_members_check_insert
      before insert on public.safe_space_members
      for each row execute function public.check_safe_space_member_insert();

    -- When someone leaves (or their account is deleted): an empty space is deleted, and
    -- a space left without an owner passes to the longest-standing member. Skipped when
    -- the space itself is being deleted. The space row is locked first (as on join), so
    -- two people leaving at once can't both miss each other and leave a space with no
    -- owner, or no members. Security definer: it works whichever role deletes the member.
    create or replace function public.handle_safe_space_member_left()
    returns trigger
    language plpgsql
    security definer
    set search_path = ''
    as $$
    declare
      next_owner uuid;
    begin
      perform 1 from public.safe_spaces s where s.id = old.space_id for no key update;
      if not found then
        return null;
      end if;

      select m.user_id into next_owner
        from public.safe_space_members m
        where m.space_id = old.space_id
        order by m.joined_at, m.user_id
        limit 1;

      if next_owner is null then
        delete from public.safe_spaces s where s.id = old.space_id;
      elsif not exists (
        select 1 from public.safe_space_members m where m.space_id = old.space_id and m.role = 'owner'
      ) then
        update public.safe_space_members m set role = 'owner'
          where m.space_id = old.space_id and m.user_id = next_owner;
      end if;
      return null;
    end;
    $$;

    create trigger trg_safe_space_members_after_delete
      after delete on public.safe_space_members
      for each row execute function public.handle_safe_space_member_left();

    create table public.safe_space_invites (
      id         uuid primary key default gen_random_uuid(),
      space_id   uuid not null references public.safe_spaces (id) on delete cascade,
      -- Random, made by the server; it is the secret part of the invite link.
      code       text not null,
      created_by uuid references public.users (id) on delete set null,
      expires_at timestamptz not null default now() + interval '7 days',
      revoked_at timestamptz,
      created_at timestamptz not null default now(),

      constraint uq_safe_space_invites_code unique (code),
      constraint ck_safe_space_invites_code check (code ~ '^[A-Za-z0-9_-]{16,64}$'),
      constraint ck_safe_space_invites_expiry check (expires_at > created_at)
    );

    create index ix_safe_space_invites_space on public.safe_space_invites (space_id, created_at desc);

    create table public.safe_space_entries (
      id          uuid primary key default gen_random_uuid(),
      space_id    uuid not null,
      entry_id    uuid not null,
      author_id   uuid not null,
      status      public.safe_space_entry_status not null default 'pending',
      reviewed_by uuid references public.users (id) on delete set null,
      reviewed_at timestamptz,
      shared_at   timestamptz not null default now(),

      constraint uq_safe_space_entries_space_entry unique (space_id, entry_id),
      constraint uq_safe_space_entries_id_space unique (id, space_id),
      -- The author is a member: leaving the space removes their shared entries.
      constraint fk_safe_space_entries_member foreign key (space_id, author_id)
        references public.safe_space_members (space_id, user_id) on delete cascade,
      -- The entry is the author's own.
      constraint fk_safe_space_entries_entry foreign key (author_id, entry_id)
        references public.entries (user_id, id) on delete cascade
    );

    -- A space's feed, newest first.
    create index ix_safe_space_entries_space_feed
      on public.safe_space_entries (space_id, status, shared_at desc);
    -- Where an entry is shared (its own page, and removal when it is deleted).
    create index ix_safe_space_entries_entry on public.safe_space_entries (entry_id);

    -- Only a published, live entry can be shared. A new share is approved at once unless
    -- the space requires approval and the author is not the owner.
    create or replace function public.check_safe_space_entry_insert()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    declare
      needs_review boolean;
    begin
      if not exists (select 1 from public.entries e where e.id = new.entry_id and e.user_id = new.author_id) then
        raise exception 'Only your own entries can be shared.'
          using errcode = '23514', constraint = 'ck_safe_space_entries_own_entry';
      end if;
      if not exists (
        select 1 from public.entries e
        where e.id = new.entry_id and e.status = 'published' and e.deleted_at is null
      ) then
        raise exception 'Only a published entry can be shared.'
          using errcode = '23514', constraint = 'ck_safe_space_entries_published';
      end if;

      select s.require_approval and m.role <> 'owner' into needs_review
        from public.safe_spaces s
        join public.safe_space_members m on m.space_id = s.id and m.user_id = new.author_id
        where s.id = new.space_id;

      new.status := case when coalesce(needs_review, false) then 'pending' else 'approved' end;
      new.reviewed_by := null;
      new.reviewed_at := null;
      return new;
    end;
    $$;

    create trigger trg_safe_space_entries_check_insert
      before insert on public.safe_space_entries
      for each row execute function public.check_safe_space_entry_insert();

    -- Deleting or unpublishing an entry takes it out of every space. Security definer so
    -- it works whoever updates the entry; it only touches that entry's own shares.
    create or replace function public.unshare_removed_entry()
    returns trigger
    language plpgsql
    security definer
    set search_path = ''
    as $$
    begin
      if new.deleted_at is not null or new.status <> 'published' then
        delete from public.safe_space_entries s where s.entry_id = new.id;
      end if;
      return null;
    end;
    $$;

    create trigger trg_entries_unshare_removed
      after update of deleted_at, status on public.entries
      for each row execute function public.unshare_removed_entry();

    create table public.safe_space_comments (
      id         uuid primary key default gen_random_uuid(),
      share_id   uuid not null,
      space_id   uuid not null,
      author_id  uuid not null,
      parent_id  uuid,
      -- Null exactly when deleted: a removed comment's words are gone, not just hidden.
      body       text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      deleted_at timestamptz,
      deleted_by uuid references public.users (id) on delete set null,

      constraint uq_safe_space_comments_share_id unique (share_id, id),
      -- The comment belongs to the shared entry's space.
      constraint fk_safe_space_comments_share foreign key (share_id, space_id)
        references public.safe_space_entries (id, space_id) on delete cascade,
      -- The author is a member: leaving the space removes their comments.
      constraint fk_safe_space_comments_member foreign key (space_id, author_id)
        references public.safe_space_members (space_id, user_id) on delete cascade,
      -- A reply stays under the same shared entry.
      constraint fk_safe_space_comments_parent foreign key (share_id, parent_id)
        references public.safe_space_comments (share_id, id) on delete cascade,
      constraint ck_safe_space_comments_body
        check (body is null or (char_length(body) between 1 and 2000 and body = btrim(body))),
      constraint ck_safe_space_comments_body_deleted
        check ((body is null) = (deleted_at is not null)),
      constraint ck_safe_space_comments_not_own_parent
        check (parent_id is null or parent_id <> id),
      constraint ck_safe_space_comments_deleted
        check (deleted_by is null or deleted_at is not null)
    );

    -- A thread, oldest first.
    create index ix_safe_space_comments_share
      on public.safe_space_comments (share_id, created_at);
    -- A member's comments in a space (removed when they leave).
    create index ix_safe_space_comments_member
      on public.safe_space_comments (space_id, author_id);
    -- Serves the parent foreign key's cascade.
    create index ix_safe_space_comments_parent
      on public.safe_space_comments (share_id, parent_id) where parent_id is not null;

    create trigger trg_safe_space_comments_set_updated_at
      before update on public.safe_space_comments
      for each row execute function public.set_updated_at();

    -- Comments only on approved entries, and replies one level deep.
    create or replace function public.check_safe_space_comment_insert()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      if not exists (
        select 1 from public.safe_space_entries s where s.id = new.share_id and s.status = 'approved'
      ) then
        raise exception 'Comments are only allowed on approved entries.'
          using errcode = '23514', constraint = 'ck_safe_space_comments_approved';
      end if;
      if new.parent_id is not null and exists (
        select 1 from public.safe_space_comments c where c.id = new.parent_id and c.parent_id is not null
      ) then
        raise exception 'A reply cannot have replies.'
          using errcode = '23514', constraint = 'ck_safe_space_comments_one_level';
      end if;
      return new;
    end;
    $$;

    create trigger trg_safe_space_comments_check_insert
      before insert on public.safe_space_comments
      for each row execute function public.check_safe_space_comment_insert();

    -- Row level security. These helpers answer only "am I a member / the owner of this
    -- space?" for the signed-in user. They are security definer so policies on the
    -- members table can use them without recursing into its own policy.
    create or replace function public.is_safe_space_member(space uuid)
    returns boolean
    language sql
    stable
    security definer
    set search_path = ''
    as $$
      select exists (
        select 1 from public.safe_space_members m
        where m.space_id = space and m.user_id = (select auth.uid())
      );
    $$;

    create or replace function public.is_safe_space_owner(space uuid)
    returns boolean
    language sql
    stable
    security definer
    set search_path = ''
    as $$
      select exists (
        select 1 from public.safe_space_members m
        where m.space_id = space and m.user_id = (select auth.uid()) and m.role = 'owner'
      );
    $$;

    revoke all on function public.is_safe_space_member(uuid) from public, anon;
    revoke all on function public.is_safe_space_owner(uuid) from public, anon;
    grant execute on function public.is_safe_space_member(uuid) to authenticated;
    grant execute on function public.is_safe_space_owner(uuid) to authenticated;

    revoke all on function public.check_safe_space_member_insert() from public, anon, authenticated;
    revoke all on function public.handle_safe_space_member_left() from public, anon, authenticated;
    revoke all on function public.check_safe_space_entry_insert() from public, anon, authenticated;
    revoke all on function public.unshare_removed_entry() from public, anon, authenticated;
    revoke all on function public.check_safe_space_comment_insert() from public, anon, authenticated;

    alter table public.safe_spaces enable row level security;
    alter table public.safe_space_members enable row level security;
    alter table public.safe_space_invites enable row level security;
    alter table public.safe_space_entries enable row level security;
    alter table public.safe_space_comments enable row level security;

    create policy safe_spaces_select_member on public.safe_spaces
      for select to authenticated using (public.is_safe_space_member(id));

    create policy safe_space_members_select_member on public.safe_space_members
      for select to authenticated using (public.is_safe_space_member(space_id));

    create policy safe_space_invites_select_owner on public.safe_space_invites
      for select to authenticated using (public.is_safe_space_owner(space_id));

    -- Approved entries: every member. Pending or rejected: only the author and the owner.
    create policy safe_space_entries_select_member on public.safe_space_entries
      for select to authenticated
      using (
        public.is_safe_space_member(space_id)
        and (status = 'approved' or author_id = (select auth.uid()) or public.is_safe_space_owner(space_id))
      );

    create policy safe_space_comments_select_member on public.safe_space_comments
      for select to authenticated
      using (
        public.is_safe_space_member(space_id)
        and exists (select 1 from public.safe_space_entries s where s.id = share_id and s.status = 'approved')
      );

    -- A shared entry is readable by whoever can see its share (the share policy above).
    create policy entries_select_shared on public.entries
      for select to authenticated
      using (
        deleted_at is null
        and exists (select 1 from public.safe_space_entries s where s.entry_id = entries.id)
      );

    -- Read only for members; every write goes through the server.
    revoke all on public.safe_spaces from anon, authenticated;
    revoke all on public.safe_space_members from anon, authenticated;
    revoke all on public.safe_space_invites from anon, authenticated;
    revoke all on public.safe_space_entries from anon, authenticated;
    revoke all on public.safe_space_comments from anon, authenticated;
    grant select on public.safe_spaces to authenticated;
    grant select on public.safe_space_members to authenticated;
    grant select on public.safe_space_invites to authenticated;
    grant select on public.safe_space_entries to authenticated;
    grant select on public.safe_space_comments to authenticated;
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    drop policy if exists entries_select_shared on public.entries;
    drop trigger if exists trg_entries_unshare_removed on public.entries;

    drop table if exists public.safe_space_comments;
    drop table if exists public.safe_space_entries;
    drop table if exists public.safe_space_invites;
    drop table if exists public.safe_space_members;
    drop table if exists public.safe_spaces;

    drop function if exists public.is_safe_space_member(uuid);
    drop function if exists public.is_safe_space_owner(uuid);
    drop function if exists public.check_safe_space_member_insert();
    drop function if exists public.handle_safe_space_member_left();
    drop function if exists public.check_safe_space_entry_insert();
    drop function if exists public.unshare_removed_entry();
    drop function if exists public.check_safe_space_comment_insert();

    drop type if exists public.safe_space_entry_status;
    drop type if exists public.safe_space_role;

    alter table public.entries
      drop constraint if exists fk_entries_mood_color,
      drop constraint if exists uq_entries_user_id,
      drop column if exists mood_color_id;
  `);
};
