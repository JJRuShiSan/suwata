/**
 * Safe Spaces: in a space that requires approval, editing an approved entry sends it
 * back to the owner. Approval means the owner has seen what the group sees, so a change
 * to what members read (title, body, tags or mood) waits for review again.
 *
 * - Only shares that are approved, in spaces with require_approval on, from authors who
 *   are not the owner. The owner's own entries never wait.
 * - Saving with nothing changed (an autosave of the same text) changes nothing. Removing
 *   the entry's mood (or deleting that mood from the palette) only takes something away,
 *   so it doesn't count; setting or changing a mood does.
 * - While pending, the entry and its comments are hidden from other members (RLS); the
 *   comments come back with it when the owner approves.
 * - Rejected shares stay rejected when edited; sending one again is a server action.
 *
 * Two related cases, so nothing waits on a rule that no longer applies:
 * - Turning require_approval off approves the space's pending entries.
 * - A member who becomes owner (handover) has their pending entries approved, since the
 *   owner's entries never wait.
 */

/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    -- Security definer so it works whoever updates the entry; it only touches that
    -- entry's own shares.
    create or replace function public.resubmit_edited_entry()
    returns trigger
    language plpgsql
    security definer
    set search_path = ''
    as $$
    begin
      -- A deleted or unpublished entry is about to leave every space anyway.
      if new.deleted_at is not null or new.status <> 'published' then
        return null;
      end if;
      if new.title is distinct from old.title
        or new.body is distinct from old.body
        or new.tags is distinct from old.tags
        or (new.mood_color_id is not null and new.mood_color_id is distinct from old.mood_color_id)
      then
        update public.safe_space_entries se
          set status = 'pending', reviewed_by = null, reviewed_at = null
          from public.safe_spaces s, public.safe_space_members m
          where se.entry_id = new.id
            and se.status = 'approved'
            and s.id = se.space_id and s.require_approval
            and m.space_id = se.space_id and m.user_id = se.author_id and m.role <> 'owner';
      end if;
      return null;
    end;
    $$;

    revoke all on function public.resubmit_edited_entry() from public, anon, authenticated;

    create trigger trg_entries_resubmit_edited
      after update of title, body, tags, mood_color_id on public.entries
      for each row execute function public.resubmit_edited_entry();

    -- Approval turned off: nothing in the space waits any more.
    create or replace function public.approve_pending_when_review_off()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      if old.require_approval and not new.require_approval then
        update public.safe_space_entries se
          set status = 'approved'
          where se.space_id = new.id and se.status = 'pending';
      end if;
      return null;
    end;
    $$;

    create trigger trg_safe_spaces_approve_pending_when_review_off
      after update of require_approval on public.safe_spaces
      for each row execute function public.approve_pending_when_review_off();

    -- A new owner's own entries never wait. Security definer: handover also runs inside
    -- the account-deletion cascade.
    create or replace function public.approve_new_owner_pending()
    returns trigger
    language plpgsql
    security definer
    set search_path = ''
    as $$
    begin
      if new.role = 'owner' and old.role <> 'owner' then
        update public.safe_space_entries se
          set status = 'approved'
          where se.space_id = new.space_id and se.author_id = new.user_id and se.status = 'pending';
      end if;
      return null;
    end;
    $$;

    create trigger trg_safe_space_members_approve_new_owner_pending
      after update of role on public.safe_space_members
      for each row execute function public.approve_new_owner_pending();

    revoke all on function public.approve_pending_when_review_off() from public, anon, authenticated;
    revoke all on function public.approve_new_owner_pending() from public, anon, authenticated;
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    -- Shares already moved to pending or approved stay as they are.
    drop trigger if exists trg_safe_space_members_approve_new_owner_pending on public.safe_space_members;
    drop trigger if exists trg_safe_spaces_approve_pending_when_review_off on public.safe_spaces;
    drop trigger if exists trg_entries_resubmit_edited on public.entries;
    drop function if exists public.approve_new_owner_pending();
    drop function if exists public.approve_pending_when_review_off();
    drop function if exists public.resubmit_edited_entry();
  `);
};
