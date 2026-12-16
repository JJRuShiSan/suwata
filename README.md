# Suwata

*Suwata* is Bisaya for **"write it."** It is a journal you can keep private or share. Write an entry like a diary (with pictures and graphics), tick off your daily routine and to-dos, log how you feel, and see it all on a calendar. When you want company, share an entry with the community and read the reflections other people leave on it.

## What is Suwata?

Suwata has five main screens, always one click away in the top navbar: **Home · Journals · Calendar · Mood · To-Do**. Your **profile** sits at the right end of the navbar.

| Screen | What it does |
|---|---|
| **Home** | Today at a glance: the date, "How are you feeling today?", a quote, your daily routine, your streak, a motivational picture and your latest journal entries. |
| **Journals** | Two tabs: **My Entries** and **Community**. A **New Entry** button opens the editor. |
| **Calendar** | A month grid, with today's date, reminders and upcoming tasks in a side column. |
| **Mood** | The mood board: how each day felt, collected over a month. |
| **To-Do** | Today's tasks with descriptions and sub-tasks, and a detail panel to edit them. |
| **Profile** | Photo, name, bio, general settings and profile settings. |

## Core Principles

**Private first.** Every entry, task, routine and mood starts private. Nothing reaches the community unless you share it, and you can unshare at any time. In the editor, the **eye button** sets who can see the entry.

**Sharing is a visibility change, not a copy.** Sharing an entry sets its `visibility` to `community` and records `shared_at`. Unsharing sets it back to `private`. The Community tab only ever reads entries that are currently shared.

**Reflections are replies, not reactions.** A reflection is a short, written response to a shared entry. There are no likes and no follower counts. The aim is a quiet, kind space.

**A diary, not a form.** The editor is free-form: write, add pictures, add graphics (stickers and drawings). The body is stored as Markdown with media references, so an entry stays portable.

**Nothing is hard-deleted by accident.** Deleting an entry, reflection or task sets `deleted_at` (soft delete). The record stays for the author's own export.

**Your words are yours.** Authors can export all entries as Markdown or JSON, and can delete their account and data.

**The calendar is derived, never stored.** There is no `calendar` table. A day is a date, and its content is whatever entries, tasks and mood carry that date. Month summaries come from queries and pure functions in `src/lib/calendar.ts`.

**The streak is derived too.** The streak is the number of consecutive days, ending today, with at least one published entry. It is computed by `src/lib/streak.ts` from `local_date` values. It is never stored.

**Days belong to the user's timezone.** Every dated row stores a `local_date` (`YYYY-MM-DD`) worked out from `users.timezone` when it is written. A late-night entry never lands on the wrong day.

**The server owns authorship and visibility.** The client may *ask* to share. The server checks ownership and sets `shared_at`.

## Screens in Detail

These describe the *intent* of the rough website sketch, not a pixel-exact spec. Layouts, labels and URLs are expected to change. The sketch is a desktop layout; see [UI Priorities](#ui-priorities) for how it adapts to phones.

### Landing (`/`)
The first page every visitor sees, and where the navbar logo leads. Members see their usual navbar; guests see the same dark bar with **Sign up** and **Sign in**. Three questions ("Had a blast? Had a bad day? Got something in mind?"), each answered **Suwata**, a line about what Suwata is, and **Start journaling** (to sign-up for guests, to Home for members), with the sky-and-hills logo beside them. More sections will be added here.

### Sign in (`/login`)
A split screen. On the left: the Suwata logo, a short description of the site and a round landscape illustration. On the right, a dark panel with **Sign In**: an *Email address / Username* field, a *Password* field, an "or" divider and **Sign In with Google**. A link leads to sign up.

### Home (`/home`)
A board of cards:
- **Date today** and **"How are you feeling today?"** The second card is a one-tap mood picker that sets today's mood.
- **Quote** banner, one quote per day.
- **Daily routine**: your recurring checklist for today (checkboxes).
- **Streak**: e.g. "4 days".
- **Motivational picture**: a picture you choose (or a default one).
- **Journal entries**: your latest entries in a scrollable list.

### Journals (`/journals`)
- A toggle: **My Entries** | **Community**.
- **New Entry** button (a round "+" with a label) at the top right.
- A scrollable list of entry cards. In **Community**, cards show the author and a reflection count.

### New entry (`/journals/new`, edit at `/journals/[entryId]/edit`)
A warm panel titled **"What do you feel?"** with a large writing area. You can write, add pictures and add graphics. Buttons at the bottom right:
- **👁 (eye)**: who can see this entry, **Only you** or **Community**.
- **Cancel**: leave without saving (a draft is kept if you wrote something).
- **Submit**: publish the entry.

### Calendar (`/calendar`)
- **Left column:** date today, **Reminders** (tasks due today or earlier) and **Upcoming tasks** (due in the next 7 days), both as checkboxes.
- **Right:** the month grid. Each day shows a small box in its mood's colour beside the date, and how many entries were written. Click a day for that day's entries.

### Mood (`/mood`)
The mood board, titled **Mood**.
- **Left:** a small month calendar with month and year pickers. Click a day, pick how you felt, and the day fills with that mood's colour. Below the calendar, once a day is picked, a short **note** for that day (separate from journal entries). Days still ahead can't be marked.
- **Right:** **"How are we feeling today?"** and **Customize your mood color**: one row per mood, a colour square (opens a colour picker) and the mood's name (type to rename), then **Add more**.

### To-Do (`/todo`)
- **Left:** a **TODAY** list: tasks due today, overdue (with **Move to today**) or without a date. Each task has a checkbox, a title and a "⋮" menu (Edit, Move to today, Remove due date, Delete). Click a task to open it: it expands to show its description and sub-tasks. Done tasks are struck through and stay until the day ends. Below: **Add a task for today**, then **Later** for tasks due after today.
- **Right:** a detail panel for the open task: editable name, **Due** date, **Description** (saves as you type), and **Sub-tasks** with checkboxes and an add (+) row. On phones the panel opens inside the list, under its task.

### Profile (`/profile`)
A round profile photo (the sky-and-hills picture until you add one), your **name** over a lavender rule, and your **bio**. Below, two subtitled groups, with each setting on its own card (its name and a short line on the left, its control on the right):
- **Profile settings:** photo (JPEG, PNG or WebP, up to 2 MB), name, username and bio.
- **General settings:** time zone, theme (Light, Dark or Match my device, saved to your account), export (your journal as Markdown, or everything as JSON), sign out, and delete account (at once, after typing your username).

Who can see your profile and blocked users come with the Community work.

## Key Features

**Rich diary editor.** Pictures and graphics inline with the text, with autosaved drafts. An entry is a draft until you press Submit.

**Community and reflections.** Browse shared entries. Reflect on an entry. Authors can hide a reflection on their own entry. Anyone can report an entry or a reflection.

**Mood of the day.** Choose one mood a day, with an optional short note. Your moods are your own: everyone starts with Joyful, Calm, Okay, Anxious, Sad and Angry, and can rename, recolour, remove or add moods (up to 20). Changing a day later updates it.

**Daily routine.** A personal checklist of recurring items that resets each day. Checking items off does not affect the streak.

**To-do with sub-tasks.** Tasks have a description, an optional due date and sub-tasks. Completing every sub-task offers to complete the parent. Tasks are always private.

**Calendar.** One place to see entries, mood and tasks by day.

**Quote and motivational picture.** A curated quote per day and a picture of your choice on Home.

**Search and tags.** Search your own entries by text and tag. Search never includes other people's private entries.

**Sign in your way.** Email or username with a password, or Google.

## Content Rules and Safety

- Only the author can read a `private` entry. This is enforced by RLS, not only by the UI.
- Shared entries and reflections can be **reported**. Reports go to a `reports` table for review.
- Reflections have a length limit set in one Zod validator.
- Authors can turn reflections off for one shared entry (`allow_reflections = false`).
- A user can **block** another user. Blocked users' entries and reflections are hidden from each other.
- Images are stored in a private bucket. A picture inside a shared entry is readable by signed-in members only while the entry is shared, through short-lived signed URLs.

> Journal entries are personal. Entry text and images are never written to logs, analytics or emails. Welcome emails and notifications carry no entry content.

## Look and Feel

**[docs/design/SUWATA_DESIGN_SYSTEM.md](./docs/design/SUWATA_DESIGN_SYSTEM.md) is the strict source of truth for fonts and colours.** In short:

| Element | Look |
|---|---|
| Background | Cream `#FBF6EE` (dark: `#1B151E`) |
| Navbar and sign-in panel | Aubergine `#3A2140` |
| Lines, toggles, secondary buttons | Lavender |
| Active nav pill, Sign in, Submit | Dusty rose `#DFA3AC` |
| Editor panel | Peach `#FBE4D3` |
| Cards | White surface, rounded, thin warm border (no shadows) |
| Type | EB Garamond for titles and the wordmark, Source Serif 4 for everything else. No other fonts |
| Illustration | Round sky-and-hills mark, with a dusk version in dark mode |

Every colour lives in `src/app/globals.css` as a named token in the Tailwind v4 `@theme` block, copied exactly from the design system. Components use token classes only (`bg-surface`, `text-ink-muted`, …): no new shades, opacity colours, gradients or arbitrary hex/rgb values. User-uploaded pictures are the only exception.

## Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Language | TypeScript — strict mode |
| Database | Supabase (PostgreSQL) + Supabase Auth |
| Auth | `@supabase/ssr` — email/username + password, Google OAuth |
| File storage | Supabase Storage (entry pictures, graphics, avatars) |
| Rich text | Tiptap (Markdown in, Markdown out, image nodes) |
| Calendar math | `date-fns` + `date-fns-tz` (wrapped in `src/lib/calendar.ts`) |
| Email | Resend + React Email — transactional (welcome, reflection received) |
| ORM | Drizzle ORM |
| Migrations | `node-pg-migrate` (JS builder API) |
| Validation | Zod |
| HTTP envelope | `src/lib/api/` + `src/types/api.ts` |
| Server state | TanStack Query (`src/hooks`) |
| UI-only state | Zustand (`src/stores`) |
| Styling | Tailwind CSS |
| UI primitives | Radix UI |
| Testing | Vitest (calendar math, streaks, mood summaries, validators) |

> Supabase Realtime is not used in v1. The Community feed refreshes on pull and on focus.

## Project Structure

The layout reads **frontend in `app/`, infra in `lib/`, persistence in `db/`**. Drizzle is not under `lib/`: it has its own top-level tree. Zod schemas live in `validators/`, never inside services or routes.

> **The tree below is a guide, not a contract.** The website is still a rough sketch, so page names, route folders and component folders will change as the design settles. What stays fixed is the *layering*: `app` → `hooks` → `lib/api` → route handlers → `services` → `db`. Add, rename or merge pages freely inside that.

```
suwata/
├── public/
├── src/
│   ├── app/
│   │   ├── page.tsx                        Landing page (public; navbar for members or guests)
│   │   ├── (auth)/                         Login, signup, auth actions
│   │   ├── (protected)/(app)/              Auth-guarded pages with the top navbar
│   │   │                                     e.g. home, journals, calendar, mood, todo, profile
│   │   └── api/                            All HTTP endpoints — thin: auth + Zod + delegate
│   │                                         e.g. auth, entries (+ reflections, media), community,
│   │                                         tasks, moods, routines, users
│   ├── components/                         Shared UI; one subfolder per screen for its parts
│   ├── hooks/                              Client-side hooks (use-*.ts) — TanStack Query + small device hooks
│   ├── stores/                             Zustand stores — UI-only state ONLY (never API data)
│   ├── lib/                                Helpers + clients + infra config ONLY
│   │   ├── api/                            HTTP envelope (client.ts · response.ts · errors.ts)
│   │   ├── supabase/                       Browser, server, and middleware clients
│   │   ├── env.ts · query/ · resend/ · utils.ts
│   │   └── calendar.ts · mood.ts · streak.ts   Pure, tested helpers (dates, moods, streaks)
│   ├── services/                           Business logic + DB access (*.service.ts)
│   ├── emails/                             React Email templates
│   ├── validators/                         Zod schemas (*.validator.ts) — input source of truth
│   ├── types/                              api.ts (ApiResponse<T> envelope) · db.ts (Drizzle inferred types)
│   ├── db/                                 Drizzle ORM (NOT lib/): index.ts + schema/ (one file per table, relations.ts)
│   └── middleware → src/lib/supabase/proxy.ts  (see Auth Model)
├── db/
│   └── migrations/                         node-pg-migrate JS files (NOT under src/)
├── docs/                                   Product brief, schema reference, design notes (incl. the sketch)
├── tools/
│   └── run-pg-migrate.mjs                  Migration runner (loads DIRECT_URL)
├── postcss.config.mjs                      Tailwind v4 (tokens live in src/app/globals.css)
├── next.config.ts
└── proxy.ts                                Next.js 15 instrumentation proxy (not auth)
```

## Data Flow

App data goes one direction only — never skip a layer.

```
page / client component
  │  TanStack Query hook (src/hooks/use-<thing>.ts)
  ▼
api wrapper (src/lib/api/client.ts)        ← single source of HTTP from the browser
  │  ApiResponse<T> envelope
  ▼
route handler (src/app/api/**/route.ts)    ← thin: auth + Zod + delegate
  │                                          responds with apiSuccess / apiError
  ▼
service (src/services/<thing>.service.ts)  ← ALL business logic + DB access
  │
  ▼
db (src/db, Drizzle) / Supabase
```

The editor has two extra loops that stay in the browser until they reach the API:

```
editor (Tiptap) → editor.store (draft text, dirty flag)
  ▼
use-autosave (debounced) → use-entries mutation → api wrapper → PATCH /api/entries/[id]

picture picked / dropped in the editor
  ▼
use-image-upload → POST /api/entries/[id]/media (signed upload URL) → file goes to Supabase Storage
  ▼
the entry body keeps only the media reference
```

**Strict layer rules — no exceptions for app data:**

- **Client components NEVER import from `src/services`, `src/db`, or `src/lib/supabase/{client,proxy}`.** They reach the backend only through `src/hooks` → the api wrapper.
- **Server Components NEVER import from `src/services` or `src/db`.** They reach the backend only through `fetch('/api/...')` parsed as the `ApiResponse<T>` envelope. There is no Server-Component shortcut.
- **Route handlers stay thin:** authenticate (`createClient()` from `src/lib/supabase/server` + `auth.getUser()`), validate with Zod (`safeParse` — never `parse`), delegate to a service, respond with `apiSuccess` / `apiError` / `handleApiError` from `src/lib/api/response.ts`. No business logic, no DB queries, no direct Drizzle.
- **Services own ALL business logic and DB access, including signing storage URLs.** They never touch `Request` / `Response` / `cookies`. They take plain typed inputs (including the authenticated `userId`) and scope every query to that user. Validation does not live here — services trust their inputs.
- **Auth exception:** `src/app/(auth)/actions.ts` calls the Supabase SDK directly to manage auth cookies (password and Google sign-in). It is the only place outside `lib/supabase/` allowed to do so. **App data never uses the Supabase SDK directly.**
- **Date math lives in `src/lib/calendar.ts` only, mood helpers in `src/lib/mood.ts`, streaks in `src/lib/streak.ts`, quotes in `src/lib/quotes.ts`.** All are pure and tested with no browser. Never hand-roll date or timezone logic elsewhere, and never hard-code the mood list or limits (reflection length, image size, tag count) outside their single config or validator.
- **Entry text and images never go into logs, query keys, analytics or email bodies.**

**State boundaries:**

- API data → TanStack Query (`src/hooks`). Task, routine and mood changes use optimistic updates. Each create request carries a client-generated `client_id`, so a retry after a dropped connection never creates the same entry, task or reflection twice. Never mirror API data into `useState` or Zustand.
- UI-only state → Zustand (`src/stores`): the editor's unsaved draft and dirty flag, the Journals tab (My Entries / Community), the selected task, the selected calendar day, filters. Never API payloads.
- The calendar grid is **derived** from the visible month and the month summary response. It is never stored.
- Auth context for the current session → `useSessionUser` hook (TanStack Query, `staleTime: Infinity`).

## Schema Highlights

These invariants are enforced in the database and must be respected by application code:

- **`users.id` mirrors `auth.users.id`.** The row is created by trigger, not by the app. `username` is unique (case-insensitive). `timezone` is an IANA name (default `UTC`).
- **Visibility is an enum.** `entries.visibility` is `private` (default) or `community`. `shared_at` is set only while `visibility = 'community'` (check constraint).
- **Every dated row has a `local_date`.** `entries`, `moods` and `routine_checks` store a `local_date` computed from the user's timezone when written. `tasks` store an optional `due_local_date`.
- **One mood per user per day.** `moods` has the primary key `(user_id, local_date)`. Setting a mood is an upsert; a day with neither a mood nor a note is removed.
- **A day's mood is one of the member's own.** `moods (user_id, mood_color_id)` references `mood_colors (user_id, id)`. Removing a mood colour clears it from its days (`on delete set null (mood_color_id)`); their notes stay.
- **One check per routine item per day.** `uq_routine_checks_item_date` on `(routine_id, local_date)`. Unchecking deletes that row (it is not user content, so a hard delete is fine here).
- **Sub-tasks are tasks.** `tasks (user_id, parent_id)` references `tasks (user_id, id)`, so a sub-task's parent is the same member's task. Nesting is limited to one level (`trg_tasks_check_nesting`), and a sub-task has no description or due date of its own (check constraint). Deleting a task soft-deletes its sub-tasks.
- **Reflections only on shared entries.** `trg_check_reflection_target` rejects a reflection whose entry is not `community`, is soft-deleted, or has `allow_reflections = false`.
- **Unsharing hides reflections, it does not erase them.** They stay in the table but are excluded from reads while the entry is private.
- **Soft deletes.** `deleted_at` on `entries`, `reflections` and `tasks`. Soft-deleted rows are excluded from every read, count, streak and feed.
- **Create is idempotent.** `client_id` is unique per user, so inserting the same entry, task or reflection twice does nothing.
- **Pictures belong to an entry.** Each `entry_media` row points at one object in the private `entry-media` bucket, stored under `<user_id>/<entry_id>/…`. Removing an entry hides its media; a cleanup job removes the files later.
- **Photos stay in the member's own folder.** Profile photos live in the private `avatars` bucket under `<user_id>/…`; storage RLS lets a member read and write only that folder, and `users.avatar_path` must point inside it (check constraint). The app checks a photo's real type from its bytes.
- **Deleting an account deletes everything.** Removing the auth user cascades to `public.users` and every table that belongs to the member; their photos are removed from storage first.
- **Tasks and routines are private.** There is no sharing column on them. RLS only lets the owner read or write.
- **Blocks hide both ways.** If A blocks B, A's shared entries and reflections are hidden from B, and B's from A.
- **Reports are write-only for users.** A user can create a report; only the service role reads them.
- **RLS:** a user can read and write only their own `entries`, `entry_media`, `tasks`, `routines`, `routine_checks`, `moods` and `blocks`. Signed-in members can read `community` entries and their reflections (minus blocks and soft-deleted rows). A user can edit and soft-delete only their own reflections.

### Tables (v1)

| Table | Key columns |
|---|---|
| `users` | `id` (= auth id), `username`, `display_name`, `bio`, `avatar_path`, `motivation_image_path`, `timezone`, `theme` (`system` \| `light` \| `dark`), `welcome_sent_at` |
| `entries` | `id`, `user_id`, `client_id`, `title`, `body` (Markdown), `tags` (text[]), `status` (`draft` \| `published`), `visibility` (`private` \| `community`), `allow_reflections`, `local_date`, `shared_at`, `created_at`, `updated_at`, `deleted_at` |
| `entry_media` | `id`, `entry_id`, `user_id`, `kind` (`picture` \| `graphic`), `storage_path`, `width`, `height`, `created_at` |
| `reflections` | `id`, `entry_id`, `user_id`, `client_id`, `body`, `hidden_by_author`, `created_at`, `deleted_at` |
| `tasks` | `id`, `user_id`, `client_id`, `parent_id`, `title`, `description`, `due_local_date`, `completed_at`, `position`, `created_at`, `updated_at`, `deleted_at` |
| `routines` | `id`, `user_id`, `title`, `position`, `archived_at` |
| `routine_checks` | `id`, `routine_id`, `user_id`, `local_date`, `checked_at` |
| `mood_colors` | `id`, `user_id`, `label`, `color` (`#RRGGBB`), `position`, `created_at`, `updated_at` |
| `moods` | `user_id`, `local_date`, `mood_color_id`, `note`, `created_at`, `updated_at` |
| `reports` | `id`, `reporter_id`, `target_type` (`entry` \| `reflection`), `target_id`, `reason`, `created_at`, `resolved_at` |
| `blocks` | `blocker_id`, `blocked_id`, `created_at` |

## Setup

1. Install dependencies
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your Supabase credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL` for the app through the transaction pooler, `DIRECT_URL` for migrations). Add your Resend credentials (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`) only if you need transactional email. Database routes still work without them.

3. Enable Google sign-in: in Supabase → Authentication → Providers → Google, add your Google OAuth client ID and secret. Add `http://localhost:3000/api/auth/callback` to the allowed redirect URLs.

4. Make confirmation links work in any browser: in Supabase → Authentication → Emails → **Confirm signup**, replace the link with
   ```html
   <a href="{{ .SiteURL }}/api/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/home">Confirm your email</a>
   ```
   and set Authentication → URL Configuration → **Site URL** to the app's address (`http://localhost:3000` in development). Supabase only lets you edit email templates once custom SMTP is set up (Authentication → Emails → SMTP Settings; Resend's SMTP works). Until then, the link still works, but only in the browser used to sign up.

5. Apply the database migrations (this also creates the private `avatars` bucket; `entry-media` comes with pictures in entries)
   ```bash
   npm run db:migrate
   ```

6. Start the dev server
   ```bash
   npm run dev
   ```

App runs at [localhost:3000](http://localhost:3000).

**Testing on a phone (same Wi-Fi):**
1. `npm run dev`, then find the computer's address (`ipconfig` on Windows, `ip addr` on Linux, e.g. `192.168.68.109`).
2. On the phone open `http://<that address>:3000`.
3. `allowedDevOrigins` in `next.config.ts` already allows `192.168.x.x`. On another network (e.g. a phone hotspot: `10.x.x.x` or `172.16–31.x.x`), add its range there.
4. Password sign-in works as is. For sign-up confirmation links and Google sign-in from the phone, add `http://<that address>:3000/**` to Supabase → Authentication → URL Configuration → Redirect URLs, and leave `NEXT_PUBLIC_SITE_URL` unset. (Google may refuse a raw IP address as a redirect; use a tunnel for that case.)
5. If the phone can't connect at all, allow Node.js through Windows Firewall on private networks.

## Migrations

Drizzle Kit is **not used**. Migrations are JS files in `db/migrations/` (project root — not under `src/`), applied via `node-pg-migrate` against `DIRECT_URL`. `src/db/` is the Drizzle source-of-truth only.

```bash
# Scaffold a new migration
npm run db:migrate:create -- <description>

# Apply pending migrations
npm run db:migrate

# Roll back the last migration
npm run db:migrate:down
```

- Never edit a migration file after it has been applied — write a new one.
- Keep `src/db/schema/<table>.ts` in sync with migration changes manually.
- RLS policies, triggers and storage buckets/policies go in migration files using `pgm.sql()`.
- Runner script: `tools/run-pg-migrate.mjs` — loads `DIRECT_URL` from `.env`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server on `0.0.0.0:3000` |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting |
| `npm run test` | Vitest: calendar math, streaks, mood summaries, validators |
| `npm run test:int` | Integration tests (`*.int.test.ts`) against the database in `.env`; creates and removes throwaway users |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:migrate:down` | Roll back the last migration |
| `npm run db:migrate:create -- <desc>` | Scaffold a new migration file |

## Auth Model

| Role | Account | Access |
|---|---|---|
| Member | Required | Write, share and manage their own entries, tasks, routine and moods; read the Community tab; reflect on shared entries |
| Guest | None | Login and signup pages only |

- Members sign in with **email or username + password**, or with **Google**. The login form resolves a username to its email on the server (`auth.service`), so usernames are never exposed to the browser.
- New password users confirm their email before their first sign-in. Signup lands on a check-your-email screen (`/signup/confirm`). The confirmation link is verified by `/api/auth/confirm` (token-hash) or `/api/auth/callback` (PKCE, also used by Google). Both then send a one-time welcome email via Resend (`src/services/email.service.ts`), gated by `users.welcome_sent_at` so it is sent exactly once.
- A first-time Google user is asked to pick a username before reaching Home.
- `src/lib/supabase/proxy.ts` is the auth enforcement layer. It refreshes the session on every request and redirects unauthenticated users away from `/home`, `/journals`, `/calendar`, `/mood`, `/todo` and `/profile`. Signed-in users who open `/login` are sent to `/home`.
- `(protected)/layout.tsx` is a pure passthrough — do not add auth checks here.
- In API routes, authenticate with `createClient()` from `src/lib/supabase/server` + `auth.getUser()`. Pass the resolved `userId` to the service. The service scopes every query to that `userId`.
- RLS enforces authorization at the DB level as a second line. Do not re-implement access checks in services, but do pass `userId` in so the service can scope its queries.
- The Community tab is the one place where a service reads other users' rows. It reads only `visibility = 'community'`, non-deleted entries, and applies the block list.

## UI Priorities

- **The top navbar is the primary navigation on every screen, the editor included.** It is a dark bar: logo on the left, **Home · Journals · Calendar · Mood · To-Do** in the middle, and **profile** (name plus round photo) on the right. The current page is a dusty-rose pill.
- The sketch is a **desktop layout**, so use it as a starting point, not a spec. On phones the same screens stack into one column, and the middle nav items collapse into a Menu button next to the profile picture. Tailwind: base styles are the stacked layout, `md:` / `lg:` add the board and two-column layouts.
- Cards are white and rounded, on a cream page. Lists such as journal entries scroll inside their card.
- The editor is calm and spacious. The **eye** button always states plainly who can see the entry ("Only you" or "Community") and asks before an entry goes public.
- Colour is never the only signal. Mood colours always come with a label or icon.
- Use everyday words on screen: **Only you** and **Community**, "Reflect", "How are you feeling today?". The API and database keep `private` / `community` and `reflections`.
- Overdue tasks are shown calmly, with a "move to today" action instead of red warnings.
- Avoid hover-only interactions — use tap/press states. The task "⋮" menu opens on click or tap.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.

## Roadmap (not in v1)

- Voice notes and video in entries.
- Writing prompts and weekly reflection summaries.
- Private groups ("circles") as a third visibility level.
- Shared and recurring tasks.
- Mood insights over time (trends by weekday, tags and mood).
- Push or email reminders to write and to check off tasks.
- Realtime reflections on a shared entry.
- A Bisaya / English language switch.

## Authoritative Source

For full project rules (data flow, schema invariants, migration rules, what-not-to-do), see [CLAUDE.md](./CLAUDE.md). It is the single source of truth. The README points to it for anything that could drift.

## References

- Authoritative project rules: [CLAUDE.md](./CLAUDE.md)
- Agent entry point: [AGENTS.md](./AGENTS.md) (defers to CLAUDE.md)
- Product brief: [`docs/suwata-product-brief.md`](./docs/suwata-product-brief.md)
- Schema reference: [`docs/suwata-schema.md`](./docs/suwata-schema.md)
- Community guidelines and moderation: [`docs/suwata-community-guidelines.md`](./docs/suwata-community-guidelines.md)
- Design system (fonts and colours, strict): [`docs/design/SUWATA_DESIGN_SYSTEM.md`](./docs/design/SUWATA_DESIGN_SYSTEM.md)
- Website sketch: `docs/` (the PDF you shared)
