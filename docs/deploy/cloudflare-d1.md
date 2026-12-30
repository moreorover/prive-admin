# Cloudflare D1 Deployment

## Resources

- Persistent dev preview: `dev` under `prive-admin-web-prod`
- Dev D1 database: `prive-admin-dev`
- Dev R2 uploads bucket: `prive-admin-dev`
- Unified production Worker: `prive-admin-web-prod`
- Production D1 database: `prive-admin-prod`
- Production R2 uploads bucket: `prive-admin-prod`
- Upload bucket binding: `UPLOADS_BUCKET`
- Dev SPA and API origin: `https://dev-prive-admin-web-prod.moreorover.workers.dev`
- Production SPA and API: `https://prive.salon`

GitHub Actions links dev and production to their stable URLs. Keep these links in sync with
[cloudflare.config.ts](../../apps/web/cloudflare.config.ts). For previews the workflow checks
the name and URL returned by Cloudflare against the PR configuration.

## Unified production releases

The first unified release on 2026-12-28 promoted commit `1cc75dab4b39` to `prive-admin-web-prod`.
Both the client and API use `https://prive.salon`. Existing users may need to sign in again.
The standalone `prive-admin-server-prod` Worker and `api.prive.salon` were retired on 2026-12-28.
Refresh cached split clients before using the app.

Open **Actions → Cloudflare Production Release → Run workflow**
and select `main`. Review the selected commit and any pending SQL before granting the single
`cloudflare-prod` approval. For new SQL, follow the [D1 backup and compatibility checks](#production-d1-ownership)
first. Both the active and incoming unified versions must support the new schema.

The `cloudflare-prod` concurrency group serializes releases without interrupting an active job.

1. Build, validate and dry-run the production artifact before loading credentials. Reject a stale revision.
2. Apply pending production SQL with `cf d1 migrations apply`.
3. Check `main` again after migrations.
4. Run `cf deploy --prebuilt --mode prod --no-provision` with the commit tag.
   This publishes the checked build directly, including the configured domain and triggers.

A failed migration stops deployment. Applied SQL remains in D1 if a later step fails.
Inspect migration history and current traffic before retrying. If `main` advanced, dispatch a
fresh release. Never automatically revert D1 as part of a Worker rollback.

After release, check the active commit tag and traffic in Workers deployments. Open
`https://prive.salon/login` in a browser and run the [manual checks](#validation).
GitHub runners can receive a managed challenge, so CI makes no live application requests.

### Rollback

Inspect current web traffic first. To roll back, select the
previous healthy unified web version under Workers deployments, verify its D1 compatibility and promote it
to 100%. The first unified version was `b60d6329-a9f2-4c2a-8963-24fa399cc58e`. Earlier split
versions depend on the retired API and cannot serve as rollback targets.
Recheck login, client assets and API health after propagation. Hard-refresh stale tabs.
Do not change D1 or R2 as part of a web rollback.

## Production D1 ownership

Use the approved release workflow for production migrations. The migration and deployment
steps receive only the Cloudflare account ID and API token.

Before approving future SQL, review the exact pending files, check compatibility with the active and rollback versions,
take a fresh backup and bookmark, and verify recovery. Treat applied SQL as immutable. Stop on any
baseline mismatch. After a restore to a pre-handover backup, verify the live state and reconcile the
ledger before allowing any apply. A blank CLI ledger can cause replay of all historical SQL.

## Unified development deployment

A push to `main` updates the named `dev` preview under the production Worker.
The `cloudflare-worker-dev` environment serializes access through the `cloudflare-dev` concurrency group.
The Vite plugin builds Preview output with `CLOUDFLARE_PREVIEW_BUILD=true` before credentials load.
Actions migrates the existing dev database and runs `cf previews deploy --prebuilt --mode dev --preview-name dev`.
Only the manual production workflow can publish a regular deployment.

The dev preview retains dev D1 and R2 across deployments. PR cleanup targets only numbered
`pr-<number>` previews. If Cloudflare [evicts a preview at its limit](https://developers.cloudflare.com/workers/previews/#limits),
the next dev deployment recreates it with the existing dev resources and secret.
After the hostname change, sign in again and register passkeys on the new origin if needed.

For dev rollback, redeploy a compatible known-good revision to the `dev` preview.
Do not promote it to production or rerun workflows targeting the old standalone dev Worker.
A code rollback does not revert database changes.

## D1 migrations

Dev and production use `D1_DATABASE_ID_DEV` and `D1_DATABASE_ID_PROD`. GitHub Actions runs
`cf d1 migrations apply` with `packages/db/src/migrations` and `--table cf_migrations`.
A failed command stops deployment. PR checks still detect Drizzle migration drift.

Local development runs `cf d1 migrations apply --local` with the dev binding ID and the default
local migration table. CI applies the full SQL directory twice in an isolated database and checks
that the second apply has no work.

See [Cloudflare CLI migrations and local data](https://developers.cloudflare.com/cf/projects/#local-resource-data)
and [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/).

## GitHub Actions

The shared setup action uses [setup-vp](https://github.com/voidzero-dev/setup-vp/tree/v1.23.1)
to install the frozen lockfile once. Public deployment settings live in GitHub repository variables.
Run `vp run cloudflare:config` with an authenticated GitHub CLI to refresh the ignored local file
`apps/web/.env.cloudflare.local`. CI uses repository variables directly. Local D1 uses the dev UUID
with `--local`, so changing that UUID selects a different local database.

| Setting | Repository variables |
| --- | --- |
| Parent Worker | `CLOUDFLARE_WORKER` |
| Hostnames without a scheme | `CLOUDFLARE_WORKERS_DOMAIN`, `PRODUCTION_DOMAIN` |
| D1 databases | `D1_DATABASE_NAME_DEV`, `D1_DATABASE_ID_DEV`, `D1_DATABASE_NAME_PROD`, `D1_DATABASE_ID_PROD` |
| R2 buckets | `R2_BUCKET_DEV`, `R2_BUCKET_PROD` |
| Per-PR D1 and R2 naming | `PREVIEW_STORAGE_PREFIX` followed by `-pr-<number>` |

Keep the prefix stable until existing previews have been cleaned up. Update the public settings
in the corresponding 1Password items when changing GitHub Variables.

### Credentials

Deployments use [1Password](https://github.com/1Password/load-secrets-action) with the GitHub
repository secret `OP_SERVICE_ACCOUNT_TOKEN`. Dev, preview and cleanup read `cloudflare/account-id`
and `cloudflare/api-token` from `prive-admin-cloudflare-dev`. Production uses the corresponding
fields in `prive-admin-cloudflare-prod`. The source build check requires no credentials.
Production still requires the protected `cloudflare-prod` environment.

Dev and production deployments preserve the `BETTER_AUTH_SECRET` already stored on each target.
The dev workflow checks for an existing secret binding before deploying because a newly created
preview would inherit the shared PR secret. If dev is deleted, recreate it separately with the dev
key from 1Password before resuming automation. Never use the PR key for dev or production.

Set `BETTER_AUTH_SECRET` once in the Worker's [Preview Base configuration](https://developers.cloudflare.com/workers/previews/configuration/#secrets)
from `op://prive-admin/prive-admin-cloudflare-preview/password`. From an authenticated shell
with `CLOUDFLARE_WORKER` set to the parent Worker, run

```bash
op read --no-newline op://prive-admin/prive-admin-cloudflare-preview/password |
  vpx wrangler@4.177.0 preview base-config secret put BETTER_AUTH_SECRET --worker-name "$CLOUDFLARE_WORKER"
```

All new previews receive this key. Updating the base leaves existing previews unchanged.
To migrate an existing PR or rotate its key, use `preview secret put` with the same input,
`--worker-name "$CLOUDFLARE_WORKER"` and `--name pr-<number>`. This invalidates its sessions.
Keep the independent dev and production recovery keys in 1Password up to date.

Leave the older `cloudflare-dev` and `cloudflare-preview` gates intact to protect old workflow runs.
Pending Alchemy jobs still use the workflow at their original commit. Approving an old dev job
can recreate the split Workers and replace the unified client. Keep these jobs unapproved.
The current workflows do not read Alchemy state. On 2026-12-28 the two populated Durable
Objects for `alchemy-state-store` were exported and checked for SQLite integrity before the
Worker and its namespace were deleted. The archive references retired split Workers and
deleted previews for PRs #219 and #442. Use Cloudflare for the current inventory.

### Deployment decisions (cf 1.4.0)

- Follow [Cloudflare’s CI guide](https://developers.cloudflare.com/cf/ci/) for dev and production.
  Build once without credentials and deploy the same output with the matching mode. Production also runs a dry run.
  Leave `--force` off so conflicting remote changes and traffic splits can stop deployment.
- GitHub Actions never loads or uploads auth secrets. Cloudflare supplies them at runtime.

### Triggers and concurrency

- Only pushes to `main` deploy shared dev. Its workflow applies pending migrations automatically.
- In **Settings → Environments → cloudflare-worker-preview**, keep the owner as a required
  reviewer and allow self-review. The review applies directly to the deployment job.
- Preview deployment and cleanup share a [concurrency group](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
  per PR with `cancel-in-progress: true`. A new preview or cleanup cancels the previous job,
  including a pending approval or an active preview migration or deployment. Cleanup checks
  that the PR is still closed before deleting resources.
- The manual production release applies pending SQL before publishing the Worker under one approval.

## Native PR previews

Opening, reopening, updating or marking a PR ready requests approval when the PR targets
`main`, comes from this repository, is not a draft, and the repository owner is both author
and event actor. Fork and bot PRs do not deploy. In **Actions → Cloudflare Worker Preview**,
check the revision and use **Review deployments** to approve the run. Each update needs its
own approval before the workflow can access credentials or change preview data.

[`cf previews deploy`](https://developers.cloudflare.com/cf/projects/#deploy-a-preview) builds the
unified Worker in preview mode. The GitHub deployment links to
`https://pr-<number>-prive-admin-web-prod.moreorover.workers.dev`. These URLs are public.
PR previews share the preview signing key. Each uses its own auth origin and session database.

[Worker Previews](https://developers.cloudflare.com/workers/previews/) require separate bindings
for D1 and R2 isolation. Both resources are named `prive-admin-preview-pr-<number>`.
GitHub Actions uses `cf d1` and `cf r2 buckets` directly to find or create these resources.
On an empty preview, `scripts/d1-seed.ts` runs two native D1 exports from dev in sequence.
The schema-only export preserves indexes, constraints and empty auth tables. The filtered
data-only export includes application rows and `cf_migrations`. One import combines them and
drops the empty legacy migration tables from the preview. The script checks for schema or
migration changes during export and compares imported migration records with dev.
Actions runs `cf d1 migrations apply` once to apply outstanding PR migrations.
Sign in with a dev email and password as of the first seed. Active sessions, verifications,
passkeys and two-factor secrets stay out of the copy. OAuth token fields are cleared. Accounts
requiring a second factor should use a separate test account with password login. R2 files
are not copied, so existing attachment metadata can refer to unavailable files.

The import writes `_preview_seed_state` alongside the data. Later deployments check that marker
and apply pending migrations against `cf_migrations` without refreshing data. A nonempty database must have exactly
one marker with status `dev`. Missing or unexpected markers stop deployment without changing the database. For import
timeouts, inspect D1 import status before retrying. The preview contains dev application data and password hashes.

Closing or merging an eligible PR triggers a `pull_request.closed` job. It uses only
`actions: write` to dispatch **Cloudflare Worker Preview** on `main` with the PR number.
This works for unmerged PR refs without enabling `pull_request_target`. The request job
does not check out code or use an environment.

The dispatched run shares the preview's concurrency group and uses the main-only
`cloudflare-worker-dev` environment without creating a deployment. It checks that the PR
is still closed, targets `main`, and came from the owner in this repository. Then
Actions calls `cf previews delete` before deleting the exact PR database and draining and deleting
the PR bucket with `cf`. Only the missing-preview error is ignored on retries. Cleanup never
creates resources or targets shared database IDs.
No cleanup approval is needed. To retry, use **Actions → Cloudflare Worker Preview →
Run workflow** on `main` with the closed PR number. Reopening after cleanup starts fresh.

## Deployment Ownership

Cloudflare CLI owns dev, preview and production D1 migrations. One Worker hosts all three. Production uses the manual `.github/workflows/cloudflare-prod-release.yml` release job.
See the [cutover record](production-cutover-plan.md).

## Validation

- On the deployed origin, open `/login` and verify `/trpc/healthCheck` returns JSON with `OK`.
- Check `/api/auth/get-session` on the same origin.
- Log in with an existing user.
- Open `/dashboard`, `/customers`, `/calendar`, `/cash`, `/legal-entities`, and `/documents`.
- Check Cloudflare D1 query metrics after smoke testing.

## Refresh Dev From Production

Use the guarded D1 copy script when dev needs current production data:

```bash
vp run db:copy:prod-to-dev
vp run db:copy:dev-to-local
vp run db:copy:prod-to-local
```

Append `--dry-run` to inspect table compatibility without exporting data or modifying the target.
A real copy overwrites application rows. The target schema and migration ledgers stay in place.
Stop local development before refreshing local data. Run local migrations first for a fresh dry run.
Incompatible columns block the copy. A real local copy runs local migrations before checking compatibility.

The scripts resolve names to UUIDs with `cf d1 list` and query schema with `cf d1 raw`.
Cloudflare CLI 1.4 lacks bulk D1 export and import commands. For those operations the scripts use
[Cloudflare's documented polling API](https://developers.cloudflare.com/d1/best-practices/import-export-data/).
Exports are held in memory. A local import runs a private temporary SQL file as one CLI migration with
a unique disposable tracking table. Remote imports send the reset and data together and verify the upload ETag.

Use `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` or the matching 1Password item.
Copies use the source environment credentials.
The token needs access to both databases for remote copies. Use approved credentials and handle
production exports as sensitive data. If a remote import times out, check its status before retrying.
