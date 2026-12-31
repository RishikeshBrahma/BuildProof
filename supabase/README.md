# Supabase database integration

## Repository layout

- `migrations/` contains timestamped SQL migrations. The GitHub integration reads pending files from this directory.
- `setup_research_runs.sql` is a retired pointer for old setup links. Do not execute it. The migration is the single schema definition.
- This repository has no `config.toml`. The Dashboard GitHub integration already binds the repository and production branch to a Supabase project. A CLI project reference is not needed for that binding.

The research history table matches the React client in `frontend/src/features/account/history.ts` and `database.types.ts`. It stores the owner, timestamps, question, JSONB constraints, and JSONB result. Authenticated clients can select, insert, and delete their own rows. The migration does not add update access or anonymous access. It checks existing table shape and owner policies before changing privileges, preserves compatible data, and stops on detected conflicts.

## Local validation

The Supabase CLI and Docker are needed to run a local Supabase stack. Since this repository intentionally has no CLI config file, initialize the local CLI configuration first, then use these commands:

```powershell
supabase init
supabase start
supabase db reset
supabase status
```

`supabase init` creates a local-only `config.toml` with a project ID based on the repository directory. It does not link or connect to the hosted project. `db reset` recreates the local database from migrations and is destructive to that local database. This checkout does not currently have the Supabase CLI installed, so the migration has received static review and `git diff --check` only.

Do not use `supabase db push` for local validation. The migration is intentionally not applied by this preparation task.

## GitHub integration

Supabase compares migration files under `supabase/migrations/` with migration history and applies files that have not run on the linked project. The Dashboard connection identifies the project and branch; this repository does not need a project reference in `config.toml` for that migration flow.

The BuildProof integration is configured to deploy when changes reach `main`. Merging a change that contains this migration can create `public.research_runs` in the production database. Preview branches are unavailable on the current plan, so review the migration locally before merging. Do not merge it to `main` until production deployment is intended.

This task created local files only. No SQL was run in the Dashboard and no hosted project was contacted.
