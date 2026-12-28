import assert from "node:assert/strict"

import { cf } from "./cf.ts"
import { remote } from "./d1-client.ts"
import { audit } from "./d1-history.ts"
import { verifyWorker } from "./verify-worker.ts"

const worker = "prive-admin-web-prod"
const origin = "https://prive.salon"
const legacy = "https://api.prive.salon"
const versionPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env
assert(account && token, "Missing production credentials")

type Domain = { service: string; hostname: string }
type Deployments = { deployments: { versions: { version_id: string; percentage: number }[] }[] }
type Version = {
  id: string
  annotations: Record<string, string>
  resources: { bindings: Array<{ name: string; type: string; id?: string; bucket_name?: string; text?: string }> }
}

async function metadata<T>(path: string) {
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000),
  })
  const data = (await response.json()) as { success: boolean; result: T }
  assert(response.ok && data.success, `Could not inspect ${path}`)
  return data.result
}

async function current(name: string, hostname: string) {
  const domains = await metadata<Domain[]>("workers/domains?service=" + name)
  assert(domains.some((d) => d.service === name && d.hostname === hostname))
  const { deployments } = await metadata<Deployments>(`workers/scripts/${name}/deployments`)
  const versions = deployments[0]?.versions
  assert(versions?.length === 1 && versions[0]?.percentage === 100, "Refusing to replace a traffic split")
  const id: string = versions[0].version_id
  assert(versionPattern.test(id))
  return id
}

async function checkVersion(id: string, db: string, tag?: string) {
  const v = await metadata<Version>(`workers/scripts/${worker}/versions/${id}`)
  assert.equal(v.id, id)
  if (tag) assert.equal(v.annotations["workers/tag"], tag)
  const bindings = Object.fromEntries(v.resources.bindings.map((b) => [b.name, b]))
  assert(bindings.DB?.type === "d1" && bindings.DB.id === db)
  assert(bindings.UPLOADS_BUCKET?.type === "r2_bucket" && bindings.UPLOADS_BUCKET.bucket_name === "prive-admin-prod")
  assert.equal(bindings.BETTER_AUTH_SECRET?.type, "secret_text")
  assert.equal(bindings.CORS_ORIGIN?.text, origin)
  assert.equal(bindings.BETTER_AUTH_URL?.text, origin)
  assert.equal(bindings.NODE_ENV?.text, "production")
}

async function release(db: string, previous: string, secret: string, sha: string) {
  const tag = sha.slice(0, 12)
  const { stdout, stderr } = cf(
    ["workers", "versions", "create", "--prebuilt", "--mode", "prod", "--worker", worker, "--tag", tag],
    secret,
  )
  const id = (stdout + "\n" + stderr).match(/Worker Version ID:\s*([a-f0-9-]+)/)?.[1]
  assert(id && versionPattern.test(id), "Cannot identify uploaded version. Traffic was not promoted.")
  await checkVersion(id, db, tag)
  const args = [
    "workers",
    "deployments",
    "create",
    "--worker",
    worker,
    "--strategy",
    "percentage",
    "--versions",
    JSON.stringify([{ version_id: id, percentage: 100 }]),
  ]
  cf([...args, "--dry-run"])
  assert.equal(await current(worker, "prive.salon"), previous, "Live version changed during upload")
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
const previous = await current(worker, "prive.salon")
const api = await current("prive-admin-server-prod", "api.prive.salon")
let expected = previous
if (action === "release") {
  const { GITHUB_REF, GITHUB_SHA, GITHUB_EVENT_NAME } = process.env
  assert(GITHUB_REF === "refs/heads/main" && GITHUB_EVENT_NAME === "workflow_dispatch" && GITHUB_SHA && secret)
  expected = await release(db.id, previous, secret, GITHUB_SHA)
}
await verifyWorker(origin, legacy)
assert.equal(await current(worker, "prive.salon"), expected)
assert.equal(await current("prive-admin-server-prod", "api.prive.salon"), api)
await checkVersion(expected, db.id)
console.log(`Verified unified Worker ${expected} and rollback API ${api}`)
