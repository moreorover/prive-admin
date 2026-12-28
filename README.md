# prive-admin-tanstack

## Features

- **TypeScript** - For type safety and improved developer experience
- **TanStack Start** - SSR framework with TanStack Router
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
Use `localhost` for Better Auth and passkeys. The development server ignores `VITE_SERVER_URL`.

1. Set a private local secret in `apps/web/.dev.vars`. Move your existing `BETTER_AUTH_SECRET` from
   `apps/server/.dev.vars` or create a new file if you do not have one.

   ```bash
   (set -C; umask 077; printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 32)" > apps/web/.dev.vars)
   ```

2. Run `vp run dev`. This applies pending SQL migrations to local D1 and starts `cf dev` with
   Cloudflare Vite plugin v2. Press `e` in the dev server to open the local explorer.

Local D1 and R2 data live in `apps/web/.cloudflare/state/v3`. The old Wrangler state is separate.
The local copy scripts target the new state. They overwrite existing local data.
Use `vp run db:migrate:local` to apply migrations without starting the server.
Use `vp run build:worker` to build and dry-run the unified Worker with development settings.
The hosted dev Worker uses `vp run build:worker:dev` with mode `dev`. Native PR previews use mode `preview`. The unified production Worker serves the SPA and API at `https://prive.salon`. The legacy API remains available for rollback.

Run `vp run build:worker:prod` for the unified production Worker in explicit `prod` mode.
It validates the generated bindings and routes, runs the compiled Worker with local storage and
a temporary secret, then dry-runs version upload and deployment. No Cloudflare credentials are needed.
See the [production cutover plan](docs/deploy/production-cutover-plan.md).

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
│   └── web/         # Fullstack application (React + TanStack Start)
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
- `vp run build`: Build all applications
- `vp run build:worker`: Build and validate the unified local Worker
- `vp run check-types`: Check TypeScript types across all apps
- `vp run db:generate`: Generate D1-compatible Drizzle migrations
- `vp run db:migrate`: Apply local D1 migrations with the pinned Cloudflare CLI
- `vp run db:migrate:dev`: Apply dev migrations using the dedicated `cf_migrations` table in the approved dev workflow
- `vp run db:copy:prod-to-dev`: Refresh remote dev D1 from remote production D1
- `vp run db:copy:dev-to-local`: Refresh local D1 from remote dev D1
- `vp run db:copy:prod-to-local`: Refresh local D1 from remote production D1
- `vp run db:history --target dev` or `--target prod`: Audit remote history against local SQL and a fresh schema replay
- `vp run db:history:rehearse`: Test the handover in an isolated local database
- `vp run check`: Run Oxlint and Oxfmt

## Deployment

Deployments target Cloudflare Workers, D1, and R2. The authoritative deploy
runbook is [`docs/deploy/cloudflare-d1.md`](docs/deploy/cloudflare-d1.md).

- Pull requests to `main` run source checks and the environment-gated
  Cloudflare dev deployment.
- Pushes to `main` run the environment-gated Cloudflare dev deployment. Production D1 migrations
  and Worker releases use separate manual workflows on main with `cloudflare-prod` approval.
- Runtime values live in the 1Password vault `prive-admin`, in
  environment-specific items such as `prive-admin-cloudflare-dev`.
- GitHub Actions loads 1Password values after the matching GitHub environment
  approval. Dev and PR previews use `cf` for migrations and deployment. Production D1 uses `cf_migrations`. Keep Alchemy disabled.
- Approved same-repository PRs get a native Worker Preview with a private R2 bucket and a
  dedicated D1 database seeded once from dev. Sign in with a dev email and password. Later pushes
  preserve preview data. Closing the PR removes the preview, database and bucket.
