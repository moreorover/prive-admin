# Cloudflare D1 Deployment

## Resources

- Unified dev Worker: `prive-admin-web-dev`
- Dev D1 database: `prive-admin-dev`
- Dev R2 uploads bucket: `prive-admin-dev`
- Unified production Worker: `prive-admin-web-prod`
- Production D1 database: `prive-admin-prod`
- Production R2 uploads bucket: `prive-admin-prod`
- Upload bucket binding: `UPLOADS_BUCKET`
- Dev SPA and API origin: `https://prive-admin-web-dev.moreorover.workers.dev`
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
2. Audit the pinned D1 database, apply pending SQL and verify the resulting history. When there
   is no pending SQL, the same step verifies the existing baseline and continues.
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

On 2026-12-28 at 11:59 UTC, production D1 transferred to Cloudflare CLI 1.4.0.
Keep the old Alchemy workflow disabled. Never rerun historical deployments
or destroy the old stacks. The unified Workers still use the same databases and buckets.

The fresh private backup was restored and checked before handover. The CLI ledger `cf_migrations`
contains the ten original filenames and timestamps through 0009 in Alchemy ID order.
All five columns of `d1_migrations` remain intact. The post-change audit verified the schema,
hashes, timestamps and foreign keys. Table counts matched, with no pending SQL or backfill replay.

Run `vp run db:history --target prod` for a read-only audit. The approved release job runs
`cf d1 migrations apply` with the audited production UUID, migration directory and `cf_migrations` table. The migration and deployment steps receive only the Cloudflare account ID and API token.
Never use bare remote migration commands.

Before approving future SQL, review the exact pending files, check compatibility with the active and rollback versions,
take a fresh backup and bookmark, and verify recovery. Treat applied SQL as immutable. Stop on any
baseline mismatch. After a restore to a pre-handover backup, verify the live state and reconcile the
ledger before allowing any apply. A blank CLI ledger can cause replay of all historical SQL.

## Unified development deployment

Every push to `main` deploys to `cloudflare-worker-dev`. The workflow serializes all releases against
the shared database. It builds with `vp run build:worker:dev` and dry-runs the same Build Output
before loading credentials. The dev job only needs the Cloudflare account ID and API token.

The Cloudflare Vite plugin uses `development` for the local server and `dev` for the hosted build.
The hosted build uses the existing web hostname for Better Auth, passkeys, REST and tRPC.
The workflow applies pending dev SQL with `cf d1 migrations apply` and deploys the validated artifact with
`cf deploy --prebuilt --mode dev --no-provision`. Existing sessions on the former API hostname may require signing in again.

The standalone dev Worker `prive-admin-server-dev` was retired on 2026-12-28. Preserve the shared
D1 database and R2 bucket. Do not approve a pre-cutover dev workflow or destroy
the old stack. For rollback, select a healthy unified version of `prive-admin-web-dev` under
Workers deployments. Split clients through `a7a1f4fd-af89-4956-b7e4-6aecd918b1db` require
the retired API and cannot serve as rollback targets.
A Worker rollback does not revert database changes.

## Development D1 ownership

On 2026-12-28 the [final Alchemy dev migration run](https://github.com/moreorover/prive-admin/actions/runs/51991323512)
applied `0009_blushing_robin_chapel.sql`. The backfill matched the migration predicate and the
bank statement row count matched the pre-deployment backup. A separate `cf_migrations` table
received all ten verified filenames and original application timestamps. The existing
`d1_migrations` table remains frozen with its required Alchemy hash column.

Use the dev workflow for subsequent releases. Avoid approving older workflow revisions or rerunning
pre-handover deployments. Do not write to the legacy table or run a bare remote migration command.
The dev workflow pins the UUID, directory and `--table cf_migrations`. It rejects missing baseline
rows, altered Alchemy hashes, timestamp mismatches, schema drift and out-of-order migrations.
Treat applied SQL as immutable. Later CLI entries record names and timestamps only.

## Migration audits

Run the read-only audits from the workspace root against the intended release revision.

```bash
vp run db:history --target dev
vp run db:history --target prod
```

For dev and production, GitHub Actions runs `scripts/d1.ts before-migrate` to obtain the audited
database UUID. Actions runs `cf d1 migrations apply` and requires `cf d1 migrations list` to
return an empty array. Both commands use `packages/db/src/migrations` and `--table cf_migrations`.
Then `scripts/d1.ts after-migrate` repeats the audit and blocks deployment if any SQL remains pending.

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
| `cloudflare-worker-dev` | `main` | Dev Cloudflare account ID and API token |
| `cloudflare-worker-preview` | `refs/pull/*/merge` and `main` | Dev Cloudflare account ID and API token, independent preview auth secret |

For rotations, update `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in both environments
from `prive-admin-cloudflare-dev`. These credentials are copied manually.

Dev and production deployments reuse the `BETTER_AUTH_SECRET` already stored on each Worker.
Manage initial setup and rotation separately in Cloudflare. Keep each environment’s recovery
copy in 1Password up to date. Changing the 1Password value alone does not rotate the Worker secret.

The preview environment has its own randomly generated `BETTER_AUTH_SECRET`. Changing it
invalidates existing preview sessions. Only the preview deployment step requests it.

Leave the older `cloudflare-dev` and `cloudflare-preview` gates intact to protect old workflow runs.
Pending Alchemy jobs still use the workflow at their original commit. Approving an old dev job
can recreate the split Workers and replace the unified client. Keep these jobs unapproved.
The current workflows do not read Alchemy state. On 2026-12-28 the two populated Durable
Objects for `alchemy-state-store` were exported and checked for SQLite integrity before the
Worker and its namespace were deleted. The archive references retired split Workers and
deleted previews for PRs #219 and #442. Use Cloudflare for the current inventory.

### Deployment decisions (cf 1.4.0)

- Follow [Cloudflare’s CI guide](https://developers.cloudflare.com/cf/ci/) for dev and production.
  Build once, dry-run without credentials, then deploy the same output with the matching mode.
  Leave `--force` off so conflicting remote changes and traffic splits can stop deployment.
- Only previews use `--secrets-file`. The workflow derives a key per PR, writes it to a temporary
  JSON file and unsets the source secret before calling `cf previews deploy`.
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
own approval before the workflow can access credentials or change preview data.

[`cf previews deploy`](https://developers.cloudflare.com/cf/projects/#deploy-a-preview) builds the
unified Worker in preview mode. The GitHub deployment links to
`https://pr-<number>-prive-admin-web-dev.moreorover.workers.dev`. These URLs are public.
The Worker uses that origin for auth and a PR-specific secret derived from the preview environment secret.

[Worker Previews](https://developers.cloudflare.com/workers/previews/) require separate bindings
for D1 and R2 isolation. Both resources are named `prive-admin-preview-pr-<number>`.
GitHub Actions uses `cf d1` and `cf r2 buckets` directly to find or create these resources.
On first deployment, `scripts/d1.ts preview-prefix` checks the preview database ID and copies
the migrations already applied on dev into a temporary runner directory. Actions applies that
directory with `cf d1 migrations apply`. Then `scripts/d1.ts seed-preview` rechecks the ID, dev
migration history and table compatibility before importing data from `prive-admin-dev`.
Actions then applies the full migration directory to pick up any PR-only changes.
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
Actions calls `cf previews delete` before deleting the exact PR database and draining and deleting
the PR bucket with `cf`. Only the missing-preview error is ignored on retries. Cleanup never
creates resources or targets shared database IDs.
No cleanup approval is needed. To retry, use **Actions → Cloudflare Worker Preview →
Run workflow** on `main` with the closed PR number. Reopening after cleanup starts fresh.
Legacy Alchemy stages have different names and require separate retirement.

## Deployment Ownership

Cloudflare CLI owns dev, preview and production D1 migrations. Dev and previews deploy unified
Workers. Production uses the manual `.github/workflows/cloudflare-prod-release.yml` release job.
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
