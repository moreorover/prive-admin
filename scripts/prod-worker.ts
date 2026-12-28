import assert from "node:assert/strict"
import { join } from "node:path"

import {
  productionDomain as domain,
  productionOrigin as origin,
  productionWorker as worker,
} from "../apps/web/cloudflare.config.ts"
import { activeVersion, cf, checkProductionVersion, uploadProductionVersion, web } from "./cf.ts"
import { remote } from "./d1-client.ts"
import { audit } from "./d1-history.ts"
import { reportDeployment, verifyWorker } from "./verify-worker.ts"

const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env
assert(account && token, "Missing production credentials")

type Domain = { service: string; hostname: string }
async function current() {
  const path = "workers/domains?service=" + worker
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000),
  })
  const data = (await response.json()) as { success: boolean; result: Domain[] }
  assert(response.ok && data.success, `Could not inspect ${path}`)
  assert(data.result.some((d) => d.service === worker && d.hostname === domain))
  return activeVersion()
}

async function release(db: string, previous: string, secret: string, tag: string) {
  const id = uploadProductionVersion(tag, secret)
  checkProductionVersion(id, db, tag)
  const args = [
    "workers",
    "deployments",
    "create",
    "--mode",
    "prod",
    "--strategy",
    "percentage",
    "--versions",
    JSON.stringify([{ version_id: id, percentage: 100 }]),
  ]
  cf([...args, "--dry-run"])
  assert.equal(await current(), previous, "Live version changed during upload")
  console.log(`Promoting ${id}. Previous web version ${previous}`)
  cf(args)
  return id
}

const action = process.argv[2]
assert(action === "release" || action === "verify")
const secret = process.env.BETTER_AUTH_SECRET
delete process.env.BETTER_AUTH_SECRET
const db = remote("prive-admin-prod")
const report = audit(db)
assert(
  report.legacy === 10 && !report.pending.length && !report.missing.length,
  "Production migrations must be current",
)
const previous = await current()
let expected = previous
let tag: string | undefined
if (action === "release") {
  const { GITHUB_REF, GITHUB_SHA, GITHUB_EVENT_NAME } = process.env
  assert(GITHUB_REF === "refs/heads/main" && GITHUB_EVENT_NAME === "workflow_dispatch" && GITHUB_SHA && secret)
  tag = GITHUB_SHA.slice(0, 12)
  expected = await release(db.id, previous, secret, tag)
}
await verifyWorker(origin, join(web, ".cloudflare/output/v1/workers/default/assets"))
assert.equal(await current(), expected)
checkProductionVersion(expected, db.id, tag)
if (action === "release") reportDeployment(origin)
console.log(`Verified unified Worker ${expected}`)
