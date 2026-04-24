# ScholarSync PWA

ScholarSync is a Vite + React PWA that uses PowerSync for local-first sync and Supabase Postgres as the remote write database.

## Tech Stack

- React + TanStack Router
- PowerSync Web SDK (`@powersync/web`)
- Supabase JS client (`@supabase/supabase-js`)
- Drizzle ORM
- Biome + Ultracite for lint/format

## Prerequisites

- Node.js 20+
- `pnpm`
- A Supabase project
- A PowerSync Cloud instance connected to the same Supabase Postgres database

## Quick Start

1. Install dependencies:

```bash
pnpm install
```

2. Create your env file:

```bash
cp .env.template .env.local
```

3. Fill values in `.env.local`.

4. Start the app:

```bash
pnpm dev
```

## Environment Variables

Use `.env.template` as the source of truth.

- `VITE_POWERSYNC_URL`: PowerSync instance URL
- `VITE_SUPABASE_URL`: Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anon key
- `VITE_POWERSYNC_DEV_ENDPOINT` and `VITE_POWERSYNC_DEV_TOKEN` are optional dev-token fallback values

## Supabase Setup (Required)

### 1) Table schema requirements

PowerSync writes use string UUID IDs. Your Supabase table `id` columns must be `uuid` (or `text`) and **not** `bigint`.

If `id` is `bigint`, uploads fail with:

- `22P02 invalid input syntax for type bigint`

### 2) Publication for replication

Run in Supabase SQL Editor:

```sql
drop publication if exists powersync;
create publication powersync for table public.lists, public.todos;
```

### 3) RLS policies

Ensure `INSERT`, `UPDATE`, and `DELETE` policies exist (not only `SELECT`), otherwise writes will fail with permission errors (e.g. `42501`).

## PowerSync Setup (Required)

Before expecting sync to work, verify all of these:

- PowerSync instance exists and is reachable
- Source DB connection is configured to Supabase
- Sync config is deployed (`config: edition: 3`)
- Client auth is configured for Supabase
- Supabase publication is created for synced tables

## Local Development Commands

```bash
pnpm dev
pnpm build
pnpm test
pnpm lint
pnpm format
pnpm check
```

## Notes For Contributors

- Sync connector lives in `src/db/connector.ts`.
- PowerSync connection bootstrap lives in `src/routes/_authenticated/route.tsx`.
- Do not commit real secrets in `.env.local`.
