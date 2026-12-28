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

GitHub links each deployment to the origin that passed verification. The production domain and
Workers subdomain live in [cloudflare.config.ts](../../apps/web/cloudflare.config.ts). Preview deployments
also check that Cloudflare returned the expected PR URL. No GitHub URL variables are required.

## Unified production releases

The first unified release on 2026-12-28 promoted commit `1cc75dab4b39` to `prive-admin-web-prod`.
Both the client and API use `https://prive.salon`. Existing users may need to sign in again.
Leave `prive-admin-server-prod` and `api.prive.salon` in place for cached clients and rollback.

After the workflow lands on `main`, open **Actions → Cloudflare Production Release → Run workflow**
and select `main`. Review the selected commit and any pending SQL before granting the single
`cloudflare-prod` approval. For new SQL, follow the [D1 backup and compatibility checks](#production-d1-ownership)
first. Both live Workers must remain compatible with the new schema while the release runs.

The `cloudflare-prod` concurrency group serializes releases without interrupting an active job.

1. Build, validate and dry-run the production artifact before loading credentials. Reject a stale revision.
2. Audit the pinned D1 database, apply pending SQL and verify the resulting history. When there
   is no pending SQL, the same step verifies the existing baseline and continues.
3. Check `main` again. The release script independently audits D1 and refuses any pending migration.
4. Upload the tagged web version, verify bindings and confirm the current traffic allocation
   before promotion. Verify the deployed assets and APIs on `https://prive.salon` after promotion.
   The job leaves triggers intact and does not query or deploy the legacy API.

If migration or verification fails before upload, no new Worker is published. SQL already applied
remains in D1 even if a later step fails. Inspect the migration history and current traffic before
retrying. If `main` advanced, dispatch a fresh release for the new revision. Never automatically
revert D1 as part of a Worker rollback.

The release log records the previous web version. Verify that `https://prive.salon` passes health, session
and protected export checks, and confirm the new client assets. To repeat verification independently,
build the deployed revision with `vp run build:worker:prod` and use
`vpx ./scripts/prod-worker.ts verify` with the production Cloudflare account ID and API token.
The verification path does not require the auth secret. Check signed-in flows separately.

### Rollback

A smoke check can fail after traffic moves. Inspect current web traffic first. To roll back, select the
previous healthy unified web version under Workers deployments, verify its D1 compatibility and promote it
to 100%. For a rollback across the original cutover, first verify the legacy API separately.
The last split web version `9b516a6f-3b37-4270-80ff-8d1f02555cc1` requires it.
Recheck login, client assets and API health after propagation. Hard-refresh stale tabs.
Do not change D1, R2 or the legacy Worker as part of a web rollback.

## Production D1 ownership

On 2026-12-28 at 11:59 UTC, production D1 transferred to Cloudflare CLI 1.4.0.
Keep the old workflow disabled and preserve its remote state. Never rerun historical deployments
or destroy the old stacks. The unified Workers still use the same databases and buckets.

The fresh private backup was restored and checked before handover. The CLI ledger `cf_migrations`
contains the ten original filenames and timestamps through 0009 in Alchemy ID order.
All five columns of `d1_migrations` remain intact. The post-change audit verified the schema,
hashes, timestamps and foreign keys. Table counts matched, with no pending SQL or backfill replay.

Run `vp run db:history --target prod` for a read-only audit. The release job runs
`vp run db:migrate:prod --yes` with the pinned UUID, migration directory and `cf_migrations`
table. The migration step receives only the Cloudflare account ID and API token. The Worker
step also receives the Better Auth secret. Never use bare remote migration commands.

Before approving future SQL, review the exact pending files, check compatibility with both live Workers,
take a fresh backup and bookmark, and verify recovery. Treat applied SQL as immutable. Stop on any
baseline mismatch. After a restore to a pre-handover backup, verify the live state and reconcile the
ledger before allowing any apply. A blank CLI ledger can cause replay of all historical SQL.

## Unified development deployment

Every push to `main` deploys to `cloudflare-worker-dev`. The workflow serializes all releases against
the shared database. It builds with `vp run build:worker:dev` and dry-runs the same Build Output
before loading credentials. The dev job only needs the account ID, API token and Better Auth secret.
The CLI uploads the secret from a temporary JSON file with the version. Keep the existing 1Password
fields for recovery.

The Cloudflare Vite plugin uses `development` for the local server and `dev` for the hosted build.
The hosted build uses the existing web hostname for Better Auth, passkeys, REST and tRPC.
The workflow runs `vp run db:migrate:dev` and deploys the validated artifact with
`cf deploy --prebuilt --mode dev --no-provision`. A separate step runs the shared smoke checks
without deployment credentials. Existing sessions on the former API hostname may require signing in again.

Leave the old API Worker, D1 database, R2 bucket and legacy state in place. Do not approve
a dev workflow from a pre-cutover revision or destroy the old stack. For rollback, select the
previous healthy unified version of `prive-admin-web-dev` under Workers deployments. The last split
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

## Migration audits

Run the read-only audits from the workspace root against the intended release revision.

```bash
vp run db:history --target dev
vp run db:history --target prod
```

The audit checks pinned database IDs, ordered filenames, historical SQL hashes, baseline timestamps,
schema and foreign keys. It replays the applied prefix in a disposable local D1 instance.
Stop if `legacy` differs from ten or `missing` contains any filenames. Review `pending` before
approving a migration. Never repeat the baseline or switch back to the original writer.
Even listing migrations through the CLI can create a tracking table, so the remote audit uses
read-only queries. CI applies the full SQL directory twice in an isolated database and checks
that the second apply has no work.

See [Cloudflare CLI migrations and local data](https://developers.cloudflare.com/cf/projects/#local-resource-data)
and [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/).

## GitHub Actions

The shared setup action uses [setup-vp](https://github.com/voidzero-dev/setup-vp/tree/v1.23.1)
to install the frozen lockfile once. Dev and preview use GitHub environment secrets directly.
The repository's existing 1Password service token remains repository-scoped. Only the production
release workflow references it. Production still requires the protected `cloudflare-prod`
environment and loads credentials through [1Password](https://github.com/1Password/load-secrets-action).

### Environment secrets

| Environment | Allowed refs | Credentials |
| --- | --- | --- |
| `cloudflare-worker-dev` | `main` | Dev Cloudflare account ID, API token and dev auth secret |
| `cloudflare-worker-preview` | `refs/pull/*/merge` and `main` | Dev Cloudflare account ID and API token, independent preview auth secret |

For rotations, update `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in both environments
from `prive-admin-cloudflare-dev`. These secrets are copied, not synchronized. Keep dev's
`BETTER_AUTH_SECRET` aligned with 1Password. The preview environment has its own randomly generated
`BETTER_AUTH_SECRET`. Changing it invalidates existing preview sessions. Only upload steps request it.
Leave the older `cloudflare-dev` and `cloudflare-preview` gates intact to protect old workflow runs.
Pending Alchemy jobs still use the workflow at their original commit. Approving an old dev job
can recreate the split Workers and replace the unified client. Keep these jobs unapproved.
The current dev, preview and production workflows do not read either Alchemy state Worker.
Preserve both Durable Object namespaces until their state has been inventoried and backed up.

### Deployment decisions (cf 1.4.0)

- [Build Output and deployment](https://developers.cloudflare.com/cf/projects/) support reusing
  a checked build. Dev uses `cf deploy --prebuilt --mode dev --no-provision`. Production uses
  `cf workers versions create --prebuilt --mode prod` and `cf workers deployments create` separately so the
  release can inspect bindings and recheck traffic before promotion. It leaves triggers alone.
- `scripts/cf.ts` runs the pinned workspace CLI. It passes a private, disposable JSON
  [secrets file](https://developers.cloudflare.com/api/tooling/workers/versions/create/)
  to uploads. JSON keeps dollar signs literal and lets us remove the auth secret from the child
  environment, including during preview builds.
- `scripts/verify-worker.ts` retries the login, health, signed-out session and protected export
  checks on each deployment. Production also compares the deployed JS and CSS against the local build byte for byte.
- Keep the remote history audit before applying SQL. CLI migration tracking alone does not verify
  the frozen hashes, original timestamps or schema against a local replay.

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
own approval before `vp run preview:deploy` can access credentials or change preview data.

[`cf previews deploy`](https://developers.cloudflare.com/cf/projects/#deploy-a-preview) builds the
unified Worker in preview mode. After verification the GitHub deployment links to
`https://pr-<number>-prive-admin-web-dev.moreorover.workers.dev`. These URLs are public.
The Worker uses that origin for auth and a PR-specific secret derived from the preview environment secret.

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
timeouts, inspect D1 import status before retrying. The preview contains dev application data and password hashes.

Closing or merging an eligible PR triggers a `pull_request.closed` job. It uses only
`actions: write` to dispatch **Cloudflare Worker Preview** on `main` with the PR number.
This works for unmerged PR refs without enabling `pull_request_target`. The request job
does not check out code or use an environment.

The dispatched run shares the preview's concurrency group and uses the main-only
`cloudflare-worker-dev` environment without creating a deployment. It checks that the PR
is still closed, targets `main`, and came from the owner in this repository. Then
`vp run preview:cleanup` removes the native preview, its database, R2 objects and bucket.
No cleanup approval is needed. To retry, use **Actions → Cloudflare Worker Preview →
Run workflow** on `main` with the closed PR number. Reopening after cleanup starts fresh.
Legacy Alchemy stages have different names and require separate retirement.

## Deployment Ownership

Cloudflare CLI owns dev, preview and production D1 migrations. Dev and previews deploy unified
Workers. Production uses the manual `.github/workflows/cloudflare-prod-release.yml` release job.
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
