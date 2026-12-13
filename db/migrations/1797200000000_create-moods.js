/**
 * Mood board: each member's own moods (a name and a colour they choose) and the mood
 * and short note they keep for a day.
 *
 * - public.mood_colors: the member's palette. Every member starts with the six default moods
 *   (design system §8 Fill colours); they can rename, recolour, add and remove them.
 *   Colours are stored as uppercase #RRGGBB.
 * - public.moods: one row per member per day, with an optional mood and an optional
 *   note (separate from journal entries). Removing a mood clears it from those days
 *   (the note stays). The composite foreign key keeps a day's mood the member's own.
 * - RLS: a member reads and writes only their own rows.
 */

/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    create table public.mood_colors (
      id         uuid primary key default gen_random_uuid(),
      user_id    uuid not null references public.users (id) on delete cascade,
      label      text not null,
      color      text not null,
      position   integer not null default 0,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),

      constraint uq_mood_colors_user_id unique (user_id, id),
      constraint ck_mood_colors_label
        check (char_length(label) between 1 and 30 and label = btrim(label)),
      constraint ck_mood_colors_color
        check (color ~ '^#[0-9A-F]{6}$')
    );

    create index ix_mood_colors_user_position on public.mood_colors (user_id, position);

    create trigger trg_mood_colors_set_updated_at
      before update on public.mood_colors
      for each row execute function public.set_updated_at();

    create table public.moods (
      user_id    uuid not null references public.users (id) on delete cascade,
      local_date date not null,
      mood_color_id    uuid,
      note       text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),

      primary key (user_id, local_date),
      -- A day's mood is one of the member's own; removing it clears only mood_color_id.
      constraint fk_moods_mood_color foreign key (user_id, mood_color_id)
        references public.mood_colors (user_id, id) on delete set null (mood_color_id),
      constraint ck_moods_note
        check (note is null or char_length(note) between 1 and 280)
    );

    create trigger trg_moods_set_updated_at
      before update on public.moods
      for each row execute function public.set_updated_at();

    -- Every member starts with the six default moods.
    create or replace function public.seed_default_mood_colors(member uuid)
    returns void
    language sql
    set search_path = ''
    as $$
      insert into public.mood_colors (user_id, label, color, position) values
        (member, 'Joyful',  '#E9B23F', 0),
        (member, 'Calm',    '#6FB8A6', 1),
        (member, 'Okay',    '#B8AF9C', 2),
        (member, 'Anxious', '#E39A5C', 3),
        (member, 'Sad',     '#7F9ED6', 4),
        (member, 'Angry',   '#D8685F', 5);
    $$;

    create or replace function public.handle_new_user_mood_colors()
    returns trigger
    language plpgsql
    security definer
    set search_path = ''
    as $$
    begin
      perform public.seed_default_mood_colors(new.id);
      return new;
    end;
    $$;

    revoke all on function public.seed_default_mood_colors(uuid) from public, anon, authenticated;
    revoke all on function public.handle_new_user_mood_colors() from public, anon, authenticated;

    create trigger trg_users_seed_mood_colors
      after insert on public.users
      for each row execute function public.handle_new_user_mood_colors();

    -- Members who signed up before this migration get the defaults too.
    select public.seed_default_mood_colors(u.id)
    from public.users u
    where not exists (select 1 from public.mood_colors m where m.user_id = u.id);

    -- Row level security: own rows only.
    alter table public.mood_colors enable row level security;
    alter table public.moods enable row level security;

    create policy mood_colors_select_own on public.mood_colors
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy mood_colors_insert_own on public.mood_colors
      for insert to authenticated with check ((select auth.uid()) = user_id);
    create policy mood_colors_update_own on public.mood_colors
      for update to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
    create policy mood_colors_delete_own on public.mood_colors
      for delete to authenticated using ((select auth.uid()) = user_id);

    create policy moods_select_own on public.moods
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy moods_insert_own on public.moods
      for insert to authenticated with check ((select auth.uid()) = user_id);
    create policy moods_update_own on public.moods
      for update to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
    create policy moods_delete_own on public.moods
      for delete to authenticated using ((select auth.uid()) = user_id);

    -- Column privileges: never id, user_id changes or the timestamps the database keeps.
    revoke all on public.mood_colors from anon, authenticated;
    grant select, delete on public.mood_colors to authenticated;
    grant insert (user_id, label, color, position) on public.mood_colors to authenticated;
    grant update (label, color, position) on public.mood_colors to authenticated;

    revoke all on public.moods from anon, authenticated;
    grant select, delete on public.moods to authenticated;
    grant insert (user_id, local_date, mood_color_id, note) on public.moods to authenticated;
    grant update (mood_color_id, note) on public.moods to authenticated;
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    drop trigger if exists trg_users_seed_mood_colors on public.users;
    drop function if exists public.handle_new_user_mood_colors();
    drop function if exists public.seed_default_mood_colors(uuid);
    drop table if exists public.moods;
    drop table if exists public.mood_colors;
  `);
};
