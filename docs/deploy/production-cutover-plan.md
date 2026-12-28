# Production Worker and D1 cutover record

Investigation on 2026-12-28 at `335e027` on [PR #502](https://github.com/moreorover/prive-admin/pull/502).
D1 ownership and the unified Worker cutover completed on 2026-12-28. Alchemy remains disabled.
The legacy API is still live. Its eventual retirement requires a separate decision.
See the [release and rollback runbook](cloudflare-d1.md).

## Offline build implemented after the investigation

Run `vp run build:worker:prod` from the repository root. The PR source build runs the same check
with a deliberately invalid split API origin to catch accidental client configuration leaks.
The script builds explicit `prod` mode, validates Build Output, dispatches local requests to the
compiled Worker with Miniflare, and checks version creation and deployment with `--dry-run`.
Both checks use the same prebuilt output. Deployment validation also disables provisioning.
No credentials, remote resources, D1 migrations or production workflow approvals are involved.

The production entrypoint rejects requests reaching the API outside `https://prive.salon`.
Static assets may still be served on other hosts. Confirm account-level access policy before
any upload. The standalone client remains buildable in default `production` mode.

## Pre-handover evidence and limits

| Read-only check | Result at inspection |
| --- | --- |
| Cloudflare web deployment | `prive-admin-web-prod`, 100% on `9b516a6f-3b37-4270-80ff-8d1f02555cc1`, no application bindings |
| Cloudflare API deployment | `prive-admin-server-prod`, 100% on `1b414593-f3c8-499a-b4be-384e82ac85ef` |
| Custom domains | `prive.salon` on web and `api.prive.salon` on server. Both have workers.dev and version URLs enabled under `moreorover`. The older runbook's generated hosts are stale. |
| Current API configuration | `CORS_ORIGIN=https://prive.salon`, `BETTER_AUTH_URL=https://api.prive.salon`. Both Workers use compatibility date `2026-08-01`. |
| Existing API storage | `DB` is `prive-admin-prod` UUID `584abb96-8a47-4c60-8153-595410fc8271`. `UPLOADS_BUCKET` is the existing R2 bucket `prive-admin-prod`. |
| Production D1 audit | Ten ordered Alchemy entries through `0009_blushing_robin_chapel.sql` match the repository SHA-256 hashes. Timestamps present, schema matches local replay, foreign key check clean. No pending SQL. |
| Ledger inspection | Only `d1_migrations` exists of the two ledgers. Alchemy requires `hash TEXT NOT NULL`. All ten names reported as `missing` are missing from the new CLI ledger only. |
| GitHub | [Latest successful production workflow](https://github.com/moreorover/prive-admin/actions/runs/47921728115) used `3382d507`. [Older waiting run](https://github.com/moreorover/prive-admin/actions/runs/48119374972) and [pending main run](https://github.com/moreorover/prive-admin/actions/runs/51991323443) were canceled during the handover. |

The standard local rehearsal reproduced nine historical rows and one pending migration.
A separate disposable rehearsal with all ten synthetic historical rows verified the CLI-created table,
preserved ordered names and timestamps, two zero-work applies and an unchanged legacy ledger.
Neither rehearsal restored real production data. The audit does not prove backfill correctness, recoverability,
auth continuity, or live routing of a future build. The subsequent recovery check and live ledger transfer are recorded below.

## Gate 0 — Prepare and rehearse

- Keep old Alchemy deployments disabled. Preserve the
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
  From the repository root on a clean runner, run the following offline checks
  without credentials. Verify the resulting Worker, binding IDs, static assets and same-origin client. Preserve
  the reviewed output digest through promotion.

  ```sh
  vp run build:worker:prod
  ```

## Gate 1 — Completed D1 handover

A fresh full production export at 11:57 UTC matched the rehearsed snapshot byte for byte.
The isolated restore validated the schema, all table counts, row digests, integrity, foreign keys
and legacy records. The export and surrounding Time Travel bookmarks agreed. Production continued
serving traffic. The SQL dump clears `sqlite_sequence`, so the local recovery helper creates and
drops a disposable AUTOINCREMENT table first. Keep backup and recovery files private.

After disabling the old workflow and canceling both pending jobs, we verified the exact ten-file
history, schema, live Worker bindings and unchanged bookmark. The CLI initialized an empty
`cf_migrations` table. A guarded insert copied only the verified names and application timestamps.
The follow-up audit and CLI list confirmed zero pending migrations. Both deployment IDs, versions,
traffic allocations, domains, application schema and row counts were unchanged. Do not repeat this
baseline. See the [runbook](cloudflare-d1.md) for subsequent production migrations.

## Gate 2 — Completed unified Worker promotion

The production release used `cf@1.4.0`, Cloudflare Vite plugin 2.2.3 and commit `1cc75dab4b39`
from PR #502. No migration or trigger deployment ran. The web version changed via
`cf workers versions create` and `cf workers deployments create` after both dry runs passed.

| Resource | Version at cutover |
| --- | --- |
| Unified web, 100% | `b60d6329-a9f2-4c2a-8963-24fa399cc58e` |
| Web deployment | `546e89e8-576d-496c-8c80-04c6a9910010` |
| Previous split web, rollback | `9b516a6f-3b37-4270-80ff-8d1f02555cc1` |
| Legacy API, unchanged at 100% | `1b414593-f3c8-499a-b4be-384e82ac85ef` |

Before promotion the version URL served the expected assets and rejected API requests.
After promotion the dashboard redirected a signed-out browser to login. The deployed JS and CSS
matched the build. Both domains returned healthy tRPC, null signed-out session and protected
export 401 responses. An initial request served HTML during propagation. Repeated checks passed.
The D1 audit, bindings, custom domains and deployment allocations were verified again.

## Gate 3 — Keep the rollback API available

Before considering retirement, verify authenticated login, passkeys, MFA, session refresh, logout,
attachment access and streamed ZIP export with an authorized account. Review error rates, latency,
old-client traffic and external callers. Sessions on the two origins may be independent. Preserve
the API, its domain, Alchemy state and storage until retirement is explicitly approved.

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
