/**
 * public.tasks — the member's to-dos and their sub-tasks.
 *
 * - Sub-tasks are tasks: parent_id points to another task of the same member (composite
 *   foreign key on (user_id, parent_id)). Nesting stops at one level (trigger), and a
 *   sub-task is a plain checklist line: no description or due date of its own.
 * - client_id makes create idempotent: the same (user_id, client_id) is inserted once.
 * - due_local_date is optional; it is the member's own calendar day.
 * - completed_at is set while the task is done.
 * - Soft delete via deleted_at; deleting a task soft-deletes its sub-tasks too (app).
 * - Tasks are always private: there is no sharing column. RLS: own rows only.
 */

/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    create table public.tasks (
      id             uuid primary key default gen_random_uuid(),
      user_id        uuid not null references public.users (id) on delete cascade,
      client_id      uuid not null,
      parent_id      uuid,
      title          text not null,
      description    text,
      due_local_date date,
      completed_at   timestamptz,
      position       integer not null default 0,
      created_at     timestamptz not null default now(),
      updated_at     timestamptz not null default now(),
      deleted_at     timestamptz,

      constraint uq_tasks_user_client unique (user_id, client_id),
      constraint uq_tasks_user_id unique (user_id, id),
      -- A sub-task's parent is one of the member's own tasks.
      constraint fk_tasks_parent foreign key (user_id, parent_id)
        references public.tasks (user_id, id) on delete cascade,
      constraint ck_tasks_title
        check (char_length(title) between 1 and 200 and title = btrim(title)),
      constraint ck_tasks_description
        check (description is null or char_length(description) between 1 and 2000),
      constraint ck_tasks_not_own_parent
        check (parent_id is null or parent_id <> id),
      -- A sub-task is a checklist line: no description or due date of its own.
      constraint ck_tasks_subtask_plain
        check (parent_id is null or (description is null and due_local_date is null))
    );

    -- The member's live tasks, in order.
    create index ix_tasks_user_position
      on public.tasks (user_id, position)
      where deleted_at is null and parent_id is null;

    -- Sub-tasks of a task (also serves the foreign key's cascade).
    create index ix_tasks_user_parent
      on public.tasks (user_id, parent_id, position)
      where parent_id is not null;

    create trigger trg_tasks_set_updated_at
      before update on public.tasks
      for each row execute function public.set_updated_at();

    -- One level only: a sub-task's parent is not itself a sub-task, and a task that
    -- has sub-tasks can't become one.
    create or replace function public.check_task_nesting()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      if new.parent_id is not null then
        if exists (select 1 from public.tasks t where t.id = new.parent_id and t.parent_id is not null) then
          raise exception 'A sub-task cannot have sub-tasks.'
            using errcode = '23514', constraint = 'ck_tasks_one_level';
        end if;
        if exists (select 1 from public.tasks t where t.parent_id = new.id) then
          raise exception 'A task with sub-tasks cannot become a sub-task.'
            using errcode = '23514', constraint = 'ck_tasks_one_level';
        end if;
      end if;
      return new;
    end;
    $$;

    create trigger trg_tasks_check_nesting
      before insert or update of parent_id on public.tasks
      for each row execute function public.check_task_nesting();

    -- Row level security: own rows only.
    alter table public.tasks enable row level security;

    -- Soft-deleted rows stay readable to their owner (an updated row is checked against
    -- SELECT policies). Every service read filters deleted_at is null.
    create policy tasks_select_own on public.tasks
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy tasks_insert_own on public.tasks
      for insert to authenticated with check ((select auth.uid()) = user_id);
    create policy tasks_update_own on public.tasks
      for update to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

    -- Column privileges: never id, user_id, parent_id changes or the timestamps the
    -- database keeps. No hard delete.
    revoke all on public.tasks from anon, authenticated;
    grant select on public.tasks to authenticated;
    grant insert (user_id, client_id, parent_id, title, description, due_local_date, completed_at, position)
      on public.tasks to authenticated;
    grant update (title, description, due_local_date, completed_at, position, deleted_at)
      on public.tasks to authenticated;
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    drop table if exists public.tasks;
    drop function if exists public.check_task_nesting();
  `);
};
