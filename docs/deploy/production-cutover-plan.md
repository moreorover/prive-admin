# Production Worker and D1 handover proposal

Investigation on 2026-12-28 at `335e027` on [PR #502](https://github.com/moreorover/prive-admin/pull/502).
No release is authorized by this document. Keep production on Alchemy until a separate reviewed change.
Use three independent gates. First transfer migration ownership with **zero application SQL pending**.
Then replace the web Worker version while preserving both custom domains. Retire the separate API only after
the rollback window closes. Keep future application migrations out of both cutover releases.

## Offline build implemented after the investigation

Run `vp run build:worker:prod` from the repository root. The PR source build runs the same check
with a deliberately invalid split API origin to catch accidental client configuration leaks.
The script builds explicit `prod` mode, validates Build Output, dispatches local requests to the
compiled Worker with Miniflare, and checks version creation and deployment with `--dry-run`.
Both checks use the same prebuilt output. Deployment validation also disables provisioning.
No credentials, remote resources, D1 migrations or production workflow approvals are involved.

The production entrypoint rejects requests reaching the API outside `https://prive.salon`.
Static assets may still be served on other hosts. Confirm account-level access policy before
any upload. No live release path has been added. Alchemy still uses the default `production` mode.

## Evidence and limits

| Read-only check | Result at inspection |
| --- | --- |
| Cloudflare web deployment | `prive-admin-web-prod`, 100% on `9b516a6f-3b37-4270-80ff-8d1f02555cc1`, no application bindings |
| Cloudflare API deployment | `prive-admin-server-prod`, 100% on `1b414593-f3c8-499a-b4be-384e82ac85ef` |
| Custom domains | `prive.salon` on web and `api.prive.salon` on server. Both have workers.dev and version URLs enabled under `moreorover`. The older runbook's generated hosts are stale. |
| Current API configuration | `CORS_ORIGIN=https://prive.salon`, `BETTER_AUTH_URL=https://api.prive.salon`. Both Workers use compatibility date `2026-08-01`. |
| Existing API storage | `DB` is `prive-admin-prod` UUID `584abb96-8a47-4c60-8153-595410fc8271`. `UPLOADS_BUCKET` is the existing R2 bucket `prive-admin-prod`. |
| Production D1 audit | Ten ordered Alchemy entries through `0009_blushing_robin_chapel.sql` match the repository SHA-256 hashes. Timestamps present, schema matches local replay, foreign key check clean. No pending SQL. |
| Ledger inspection | Only `d1_migrations` exists of the two ledgers. Alchemy requires `hash TEXT NOT NULL`. All ten names reported as `missing` are missing from the new CLI ledger only. |
| GitHub | [Latest successful production workflow](https://github.com/moreorover/prive-admin/actions/runs/47921728115) used `3382d507`. [Older waiting run](https://github.com/moreorover/prive-admin/actions/runs/48119374972) and [pending main run](https://github.com/moreorover/prive-admin/actions/runs/51991323443) still use Alchemy. Recheck before any approval. |

The standard local rehearsal reproduced nine historical rows and one pending migration.
A separate disposable rehearsal with all ten synthetic historical rows verified the CLI-created table,
preserved ordered names and timestamps, two zero-work applies and an unchanged legacy ledger.
Neither rehearsal restored real production data. The audit does not prove backfill correctness, recoverability,
auth continuity, or live routing of a future build. No production export, bookmark restore, writes or uploads were performed.

## Gate 0 — Prepare and rehearse

- Start from the reviewed unified dev and preview work. A merge to main currently queues an Alchemy
  production job. Do not approve it as a migration step. At the approved freeze, enumerate and cancel
  stale jobs and prevent older revisions, manual dispatches and reruns from writing. Preserve the
  `cloudflare-prod` reviewer gate, serialized `cloudflare-prod` concurrency and non-canceling deployments.
  Validate the approved SHA against main again after approval. Keep production credentials out of PR jobs.
- Keep the separate explicit `prod` build mode across `apps/web/cloudflare.config.ts`, `vite.config.ts`
  and `src/utils/server-url.ts`. Leave Vite's default `production` standalone build intact during transition.
  Test that a preview, unknown mode, wrong account, unexpected resource or stale artifact cannot target prod.
- Use the existing web Worker name, date, Node compatibility flag, SPA fallback, and Worker-first
  `/api`, `/api/*`, `/trpc`, `/trpc/*` paths. Bind the exact production UUID and bucket above.
  Set both auth URL and CORS origin to `https://prive.salon`, `NODE_ENV=production`. Preserve the existing
  production Better Auth secret using a private temporary JSON secrets file. Never put it in Vite variables.
  Confirm the stored secret matches the legacy API through controlled auth tests. Do not rotate during cutover.
- Review alternate host exposure before uploading. A [version URL](https://developers.cloudflare.com/workers/versions-and-deployments/preview-urls/)
  can serve the uploaded code publicly with **production bindings** before traffic promotion. Inventory Access,
  cache rules, WAF and host restrictions for both domains. Protect alternate hosts or reject them in the
  unified Worker before dispatching APIs. Ensure the apex covers protections previously applied only to the API.
  Check that sensitive responses cannot be cached. Keep preview tests on isolated D1 and R2.
- Rehearse version upload, deployment and rollback against an isolated non-production Worker with representative
  old and new builds. Test cold loads, previously open tabs, lazy chunks, login, passkeys, MFA, cookies,
  authenticated reads, attachment upload/download and streamed ZIP export. Check existing external integrations
  and old API traffic. Capture baseline error rates and latency, with rollback ownership and thresholds agreed.
- Pin `cf@1.4.0` and `@cloudflare/vite-plugin@2.2.3` from the lockfile or revalidate after updates.
  From `apps/web` on a clean runner, run the following offline checks
  without credentials. Verify the resulting Worker, binding IDs, static assets and same-origin client. Preserve
  the reviewed output digest through promotion.

  ```sh
  vp run build:worker:prod
  ```

## Gate 1 — Transfer D1 ownership only

1. Freeze migration writers, back up Alchemy state and record both live Worker deployments and triggers.
   Disable production Alchemy deployment and destruction paths without applying a stack deletion.
   Keep the existing database, bucket, legacy table and Workers. The current dev-only migration guard must
   remain intact. Introduce a separate production command pinned to the approved account, UUID, directory,
   table and GitHub environment. No arbitrary stage or target overrides.
2. Arrange a controlled write pause for a consistent recovery point. Capture a fresh D1 Time Travel bookmark,
   verify retention, and take a protected full export including both schema and data. Restore it off production
   under equivalent access controls. Verify integrity, row counts, foreign keys, authentication data availability
   and representative 0008 personnel and 0009 internal-transfer backfills. Investigate discrepancies without
   replaying historical SQL. Rehearse the full transition on that restore before proceeding.
3. At the exact deployment revision run `vp run db:history --target prod` from the root with only the intended
   credentials. Independently confirm the expected account, live bindings, legacy ledger shape, ordered hashes,
   timestamps, 10 verified rows, no pending SQL and absent `cf_migrations`. Stop on drift. A CLI migrations
   list can create its table, so use only read-only schema queries before write approval.
4. With explicit write approval, initialize **only** `cf_migrations` using the pinned CLI's migrations list
   with the production UUID, `--table cf_migrations` and `--dir ../../packages/db/src/migrations` from
   `apps/web`. Expect ten files listed before baseline. **Do not apply them.** Verify an empty CLI ledger
   with auto-increment id, unique name and non-null applied_at. In a reviewed one-time guarded operation,
   revalidate the frozen snapshot and insert just the ten names and original timestamps from production
   `d1_migrations` ordered by legacy id. Never populate it from dev. Reject partial or unexpected records.
   If a retry finds an exact completed baseline, verify and exit without inserting again.
5. Require identical pre/post legacy records, identical application schema and counts, a clean foreign key check,
   ten matching CLI names and timestamps, empty audit `missing` and `pending`, and an empty CLI list with the
   explicit table and directory. Resume writes with the split Workers still active. Observe before Gate 2.
   Protect all applied SQL against edits in CI, including future CLI-only files whose hashes the CLI ledger
   does not record. Keep the legacy prefix frozen. Do not allow two migration writers.

## Gate 2 — Promote the unified version

1. Repeat the account, D1, deployment and domain checks. Require zero pending migrations. Recheck that the
   candidate is from the approved SHA. Load only scoped production secrets after approval. Upload the validated
   artifact using `cf workers versions create` with the same mode, worker and prebuilt flags, a SHA tag and
   the secret file. This is a production write. The pinned versions command lacks `--no-provision`, so reject
   missing or inferred resource IDs before upload. Verify the returned version's bindings and assets.
2. Use `cf workers deployments create` on **the web Worker only**, targeting the reviewed version ID at
   100% with percentage strategy in a monitored window. Validate the exact request with its `--dry-run` first.
   Separate version promotion from trigger changes. Do not deploy triggers, move domains or use force.
   Avoid a random traffic split for this first transition because the old web version cannot serve same-origin
   API requests from the new client. Allow for propagation skew even at 100%.
3. Check both domain mappings and storage bindings again. On the apex verify SPA deep links, JS and CSS,
   `/trpc/healthCheck` returning JSON OK, `/api/auth/get-session` returning JSON null when signed out,
   protected export returning 401, and an authenticated test account's login, session refresh and logout.
   Test passkey and MFA continuity. Passkey RP ID derives from CORS origin and should remain `prive.salon`.
   API-host cookies may require fresh sign-in. Verify attachment access and legacy API behavior for cached clients.
4. Observe errors, auth failures, stale assets, D1 and R2 failures and legacy API usage. Retain the former API
   and Alchemy state until old-client use has ended and rollback is explicitly retired. Account for independent
   sessions and logout on both hosts. Plan retirement as a separate review, never a stack-wide destroy.

## Stop and rollback

- Stop on any unexpected deployment, schema, marker, binding, domain, permissions or restore discrepancy.
  Record evidence before retrying. A failed baseline with intact application data does not justify restoring D1.
- For a Worker regression, redeploy the **recorded immediately preceding web version** at 100% using the same
  deployment mechanism or dashboard. Keep the old API serving. Verify old assets and API calls, refresh stale
  clients, check both hostnames and monitor until stable. Rehearse the old version's eligibility before release.
- The Worker rollback leaves D1 and R2 unchanged. Before any new SQL, the original ledger remains valid.
  Keep writers frozen until reconciled. After any CLI-only SQL, do not resume Alchemy using its stale ledger.
  Prefer a compatible forward repair. A D1 restore requires separate approval, a write pause, reconciliation
  of intervening writes and a check for R2 references that no longer match. Never restore automatically.

## References

[Cloudflare CLI builds, modes, version upload and deployment](https://developers.cloudflare.com/cf/projects/),
[Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/),
[Worker-first routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/),
[Custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/),
[Version skew](https://developers.cloudflare.com/workers/versions-and-deployments/gradual-deployments/),
[Worker rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/),
[D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/).
