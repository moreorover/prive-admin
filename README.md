# prive-admin-tanstack

## Features

- **TypeScript** - For type safety and improved developer experience
- **TanStack Router** - File-based routing for the React SPA
- **Mantine** - React component library (`@mantine/core`, `@mantine/form`, charts, dates, schedule, notifications, modals)
- **Shared UI package** - Mantine `MantineProvider`, theme, and color-scheme helpers live in `packages/ui`
- **Drizzle** - TypeScript-first ORM
- **Cloudflare D1** - SQLite-compatible database engine
- **Authentication** - Better-Auth
- **Vite+** - Unified runtime, package, build, lint, format, and test tooling

## Getting Started

First, install the dependencies:

```bash
vp install
```

## Local Development

One Cloudflare Worker serves the React SPA, Hono API and tRPC at `http://localhost:3001`.
Use `localhost` for Better Auth and passkeys.

1. Run `vp run cloudflare:config` with the GitHub CLI signed in. This saves the public repository
   variables in the ignored `apps/web/.env.cloudflare.local`. Repeat after deployment settings change.
2. Set a private local secret in `apps/web/.dev.vars`. Move your existing `BETTER_AUTH_SECRET` from
   `apps/server/.dev.vars` or create a new file if you do not have one.

   ```bash
   (set -C; umask 077; printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 32)" > apps/web/.dev.vars)
   ```

3. Run `vp run dev`. This applies pending SQL migrations to local D1 and starts `cf dev` with
   Cloudflare Vite plugin v2. Press `e` in the dev server to open the local explorer.

Local D1 and R2 data live in `apps/web/.cloudflare/state/v3`.
The production copy command overwrites local D1 application rows in this directory.
All environments track applied SQL in `cf_migrations`. For an existing local database with only
`d1_migrations`, stop the dev server and back up local D1 first. In the local D1 explorer,
verify the recorded names match the applied SQL files in order, then run
`ALTER TABLE d1_migrations RENAME TO cf_migrations` once. If both tables exist or the history
differs, reconcile the records before continuing. Fresh databases need no preparation.

Use `vp run db:migrate:local` to apply migrations without starting the server.
Use `vp run build:worker` to build and dry-run the unified Worker with development settings.
One Worker serves production at `https://prive.salon` and hosts native previews.
PR previews use mode `preview` and names such as `pr-509`.

Run `vp run build` or `vp run build:worker:prod` for the unified production Worker in explicit `prod` mode.
It builds once and runs `cf deploy --prebuilt --mode prod --no-provision --dry-run` without credentials.
See the [Cloudflare deployment guide](docs/deploy/cloudflare-d1.md).

Schema changes are generated with:

```bash
vp run db:generate
```

## UI Customization

React web apps in this stack share Mantine setup through `packages/ui`.

- Tweak the theme in `packages/ui/src/theme.ts`
- Adjust the provider (color scheme, modals, notifications) in `packages/ui/src/provider.tsx`
- Edit global styles in `packages/ui/src/styles/globals.css`
- Mantine PostCSS preset config lives in `packages/ui/postcss.config.cjs`

Import shared exports like this:

```tsx
import { Provider as UIProvider } from "@prive-admin-tanstack/ui/provider"
import { theme } from "@prive-admin-tanstack/ui/theme"
import "@prive-admin-tanstack/ui/globals.css"
```

Mantine components are imported directly from `@mantine/*` packages in app code:

```tsx
import { Button } from "@mantine/core"
```

## Git Hooks and Formatting

- Format and lint fix: `vp run check`

## Project Structure

```
prive-admin-tanstack/
├── apps/
│   ├── server/      # Worker entrypoints and Hono API
│   └── web/         # React SPA and unified Worker configuration
├── packages/
│   ├── api/         # Shared API layer
│   ├── auth/        # Authentication configuration & logic (Better-Auth)
│   ├── config/      # Shared TS / tooling config
│   ├── db/          # Database schema & queries (Drizzle)
│   ├── env/         # Shared env loading & validation
│   └── ui/          # Mantine provider, theme, and global styles
```

## Available Scripts

- `vp run dev`: Start the unified local Worker
- `vp run build`: Type-check the DB package and validate the production Worker offline
- `vp run build:worker`: Build and validate the unified local Worker
- `vp run check-types`: Check TypeScript types across all apps
- `vp run db:generate`: Generate D1-compatible Drizzle migrations
- `vp run db:migrate`: Apply local D1 migrations with the pinned Cloudflare CLI
- `vp run db:copy:prod-to-local`: Refresh local D1 from remote production D1
- `vp run check`: Run Oxlint and Oxfmt

## Deployment

Deployments target Cloudflare Workers, D1, and R2. The authoritative deploy
runbook is [`docs/deploy/cloudflare-d1.md`](docs/deploy/cloudflare-d1.md).

- Each PR preview deployment requires owner approval in GitHub Actions, including updates to an existing preview.
  GitHub Actions runs remote migrations directly with `cf d1 migrations apply`.
  Forks and bot PRs do not deploy. Pushes to `main` do not deploy.
- Run **Cloudflare Production Release** manually on `main`. One `cloudflare-prod` approval
  covers pending D1 migrations and the Worker release. Review SQL and verify recovery before
  approving a schema change. A migration failure stops deployment.
- Actions reads public settings from GitHub Variables and Cloudflare credentials from 1Password.
  Production retains its own auth secret. PR previews share the Cloudflare Preview Base secret.
- Each PR preview has a private R2 bucket and a
  dedicated D1 database seeded once from production. Review the PR before approving access to
  production data. Sessions, verifications, passkeys, two-factor records and OAuth tokens are excluded
  from the final copy. Application data and password hashes remain. Later pushes preserve preview data.
  Closing the PR removes the preview, database and bucket.
