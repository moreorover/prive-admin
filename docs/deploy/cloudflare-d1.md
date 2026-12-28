# Cloudflare D1 Deployment

## Resources

- Unified dev Worker: `prive-admin-web-dev`
- Legacy dev API retained for rollback: `prive-admin-server-dev`
- Dev D1 database: `prive-admin-dev`
- Dev R2 uploads bucket: `prive-admin-dev`
- Legacy production API retained for rollback: `prive-admin-server-prod`
- Unified production Worker: `prive-admin-web-prod`
- Production D1 database: `prive-admin-prod`
- Production R2 uploads bucket: `prive-admin-prod`
- Upload bucket binding: `UPLOADS_BUCKET`
- Legacy dev API URL: `https://prive-admin-server-dev.moreorover.workers.dev`
- Dev SPA and API origin: `https://prive-admin-web-dev.moreorover.workers.dev`
- Legacy production API: `https://api.prive.salon`
- Production SPA and API: `https://prive.salon`

## Unified production releases

The first unified release on 2026-12-28 promoted commit `1cc75dab4b39` to `prive-admin-web-prod`.
Both the client and API use `https://prive.salon`. Existing users may need to sign in again.
Leave `prive-admin-server-prod` and `api.prive.salon` in place for cached clients and rollback.

For subsequent releases, run **Cloudflare Production Worker** on main after the workflow lands.
The manual job shares the production approval gate and concurrency group with D1 migrations.
It rejects stale commits, checks the prebuilt artifact, audits D1 and stops on pending migrations.
It uploads a tagged version with the existing Better Auth secret and checks the production bindings
before routing all web traffic to it. It never deploys triggers or the legacy API. It does not apply SQL.

The release log records the previous web version. Verify that both origins pass health, session
and protected export checks, and confirm the new client assets. To repeat verification independently,
build the deployed revision with `vp run build:worker:prod` and use
`vpx ./scripts/prod-worker.ts verify` with the production Cloudflare account ID and API token.
The verification path does not require the auth secret. Check signed-in flows separately.

### Rollback

A smoke check can fail after traffic moves. Inspect current web traffic first. To roll back, select the
previous healthy web version under Workers deployments, verify its D1 compatibility and promote it
to 100%. The last split web version is `9b516a6f-3b37-4270-80ff-8d1f02555cc1` and requires
the existing API. Recheck login, client assets and API health after propagation. Hard-refresh stale
tabs. Do not change D1, R2 or the legacy Worker as part of a web rollback.

## Production D1 ownership

On 2026-12-28 at 11:59 UTC, production D1 transferred to Cloudflare CLI 1.4.0.
Keep the Alchemy workflow disabled. Preserve its state and resources. Never redeploy or destroy
the dev or prod Alchemy stacks, including from old workflow runs or revisions.

The fresh private backup was restored and checked before handover. The CLI ledger `cf_migrations`
contains the ten original filenames and timestamps through 0009 in Alchemy ID order.
All five columns of `d1_migrations` remain intact. The post-change audit verified the schema,
hashes, timestamps and foreign keys. Table counts matched, with no pending SQL or backfill replay.

Run `vp run db:history --target prod` for a read-only audit. Use **Cloudflare Production D1 Migrations**
on main after the workflow lands. It is manual, requires `cloudflare-prod` approval, rejects stale
SHAs and uses only the production Cloudflare account ID and API token from 1Password.
It runs `vp run db:migrate:prod --yes` with the pinned UUID, migration directory and `cf_migrations`
table. It cannot build or release Workers. Never use bare remote migration commands.

Before approving future SQL, review the exact pending files, check compatibility with both live Workers,
take a fresh backup and bookmark, and verify recovery. Treat applied SQL as immutable. Stop on any
baseline mismatch. After a restore to a pre-handover backup, verify the live state and reconcile the
ledger before allowing any apply. A blank CLI ledger can cause replay of all historical SQL.

## Unified development deployment

Use the GitHub `cloudflare-dev` environment for releases. The workflow serializes all releases against
the shared database. It builds with `vp run build:worker:dev` and dry-runs the same Build Output
before loading credentials. The dev job only needs the account ID, API token and Better Auth secret.
The CLI uploads the secret from a temporary JSON file with the version. Keep the existing 1Password
fields for recovery.

The Cloudflare Vite plugin uses `development` for the local server and `dev` for the hosted build.
The hosted build uses the existing web hostname for Better Auth, passkeys, REST and tRPC.
The workflow runs `vp run db:migrate:dev` and deploys the validated artifact with
`--prebuilt --mode dev --worker prive-admin-web-dev --no-provision`. It checks the login page,
session endpoint and tRPC health response on that same origin. Existing sessions on the former API
hostname may require signing in again.

Leave the old API Worker, D1 database, R2 bucket and Alchemy state in place. Do not approve
a dev workflow from a pre-cutover revision or destroy the old stack. For rollback, select the
previous healthy version of `prive-admin-web-dev` under Workers deployments. The last split
client used version `a7a1f4fd-af89-4956-b7e4-6aecd918b1db` and requires the legacy API.
A Worker rollback does not revert database changes.

## Development D1 ownership

On 2026-12-28 the [final Alchemy dev migration run](https://github.com/moreorover/prive-admin/actions/runs/51991323512)
applied `0009_blushing_robin_chapel.sql`. The backfill matched the migration predicate and the
bank statement row count matched the pre-deployment backup. A separate `cf_migrations` table
received all ten verified filenames and original application timestamps. The existing
`d1_migrations` table remains frozen with its required Alchemy hash column.

Use the dev workflow for subsequent releases. Avoid approving older workflow revisions or rerunning
pre-handover deployments. Do not write to the legacy table or run a bare remote migration command.
The dev command pins the UUID, directory and `--table cf_migrations`. It rejects missing baseline
rows, altered Alchemy hashes, timestamp mismatches, schema drift and out-of-order migrations.
Treat applied SQL as immutable. Later CLI entries record names and timestamps only.

Run these from the workspace root at the exact revision being considered for handover.

```bash
vp run db:history --target dev
vp run db:history --target prod
vp run db:history:rehearse
```

The audit checks pinned database IDs, ordered filenames, Alchemy SQL SHA-256 hashes, baseline timestamps,
schema and foreign keys. It replays the applied prefix in a disposable local D1 instance.
`missing` lists applied Alchemy names absent from the CLI ledger. This is expected for stages still
managed by Alchemy. `pending` lists unapplied SQL. The remote audit uses read-only queries because
even listing migrations through the CLI can create a tracking table.

The rehearsal simulates the legacy layout, copies the verified prefix into a separate CLI ledger,
applies only the last file, repeats the apply to check idempotence and compares the original history.
All writes in this rehearsal are local.

### Reference checklist for any future handover

1. Rehearse on an isolated restore first. Schedule a migration freeze and pause concurrent deployments.
   Recheck the target independently. Record the account, UUID, revision, full export and
   D1 Time Travel bookmark. Verify recovery before continuing.
2. Require an exact schema and hash match with no pending SQL for the baseline release.
   Investigate missing data backfills independently. Schema and history checks cannot prove row contents.
3. Disable Alchemy migration execution for that stage while retaining the D1 resource and bindings.
   Preserve the old table and Alchemy state. Never run two migration writers.
4. Use the pinned CLI with `--table cf_migrations` to initialize a new empty ledger through
   `d1 migrations list`. Confirm its columns and emptiness. In a reviewed, one-time operation, copy
   only verified names and application timestamps in legacy ID order, as in `scripts/d1-history.ts`.
   Stop if the snapshot or ledger changed. Do not copy a ledger from a different environment.
5. Rerun the audit and require both lists to be empty. Confirm that `cf d1 migrations list` with
   the same UUID, `--table cf_migrations` and `--dir ../../packages/db/src/migrations` from `apps/web`
   reports no pending files. Pin that table on every subsequent remote list and apply.
6. Smoke-test dev before repeating the entire procedure for production. Ship new schema changes
   separately. Before any new SQL runs, rollback can restore the old writer using its untouched ledger.
   After new SQL runs, freeze both writers and reconcile or restore from the verified backup after
   assessing intervening writes. A Worker rollback alone cannot restore D1.

See [Cloudflare CLI migrations and local data](https://developers.cloudflare.com/cf/projects/#local-resource-data),
[command mapping](https://developers.cloudflare.com/cf/wrangler/reference/) and
[D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/).

## GitHub Actions

- Pull requests deploy to dev through `.github/workflows/cloudflare-dev-deploy.yml` after `cloudflare-dev`
  approval.
- Pushes to `main` deploy to dev after approval. Production D1 uses a separate manual workflow
  in `.github/workflows/cloudflare-prod-migrations.yml`.
- Pull requests also run `.github/workflows/cloudflare-preview.yml` with a separate `cloudflare-preview` approval.

## Native PR previews

For a non-draft PR from this repository, approve the latest **Deploy Preview** job.
It checks the current PR head and runs `vp run preview:deploy` with dev credentials.
[`cf previews deploy`](https://developers.cloudflare.com/cf/projects/#deploy-a-preview) builds the
unified Worker in preview mode. The deployment link points to
`https://pr-<number>-prive-admin-web-dev.moreorover.workers.dev`. These URLs are public.
The Worker uses that origin for auth and a PR-specific secret derived from the dev secret.

[Worker Previews](https://developers.cloudflare.com/workers/previews/) require separate bindings
for D1 and R2 isolation. Both resources are named `prive-admin-preview-pr-<number>`.
On first deployment the workflow migrates D1 through the dev migration prefix, checks table
compatibility, imports application data from `prive-admin-dev`, then runs any PR-only migrations.
Sign in with a dev email and password as of the first seed. Active sessions, verifications,
passkeys and two-factor secrets stay out of the copy. OAuth token fields are cleared. Accounts
requiring a second factor should use a separate test account with password login. R2 files
are not copied, so existing attachment metadata can refer to unavailable files.

The import writes `_preview_seed_state` alongside the data. Later deployments check that marker
and apply pending migrations against `cf_migrations` without refreshing data. An unmarked preview
with existing rows is marked as preserved. A failed marker lookup stops deployment. For import
timeouts, inspect D1 import status before retrying. Only approve trusted code because the preview
contains dev application data and password hashes.

Closing or merging runs `vp run preview:cleanup` from main with the event's `PR_NUMBER`.
It removes the native preview first, then its database, R2 objects and bucket.
Re-run the closed job if interrupted. Reopening after cleanup starts fresh.
Until this workflow lands on main, if this migration PR closes unmerged, run
`PR_NUMBER=502 vp run preview:cleanup` from this branch with dev Cloudflare credentials.
Legacy Alchemy stages have different names and require separate retirement.

## Deployment Ownership

Cloudflare CLI owns dev, preview and production D1 migrations. Dev and previews deploy unified
Workers. Production uses the manual `.github/workflows/cloudflare-prod-worker.yml` release job.
See the [cutover record](production-cutover-plan.md).

## Validation

- On dev, open `/login` and verify `/trpc/healthCheck` returns JSON with `OK`. On the split API, open `/` and confirm `OK`.
- Open server `/api/auth/get-session`.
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
