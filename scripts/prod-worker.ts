import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"

import { remote } from "./d1-client.ts"
import { audit } from "./d1-history.ts"

const web = resolve(import.meta.dirname, "../apps/web")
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

function cf(args: string[]) {
  const result = spawnSync(join(web, "node_modules/.bin/cf"), args, {
    cwd: web,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NO_COLOR: "1" },
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(result.stderr || "Cloudflare CLI failed")
  return result.stdout + "\n" + result.stderr
}

async function release(db: string, previous: string, secret: string, sha: string) {
  const dir = mkdtempSync(join(tmpdir(), "worker-"))
  const tag = sha.slice(0, 12)
  let id: string
  try {
    const file = join(dir, "secrets.json")
    writeFileSync(file, JSON.stringify({ BETTER_AUTH_SECRET: secret }), { mode: 0o600 })
    const output = cf([
      "workers",
      "versions",
      "create",
      "--prebuilt",
      "--mode",
      "prod",
      "--worker",
      worker,
      "--tag",
      tag,
      "--secrets-file",
      file,
    ])
    const match = output.match(/Worker Version ID:\s*([a-f0-9-]+)/)
    assert(match?.[1] && versionPattern.test(match[1]), "Cannot identify uploaded version. Traffic was not promoted.")
    id = match[1]
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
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

async function get(url: string, status = 200) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: "error" })
  assert.equal(response.status, status, `Unexpected response from ${url}`)
  return response
}

async function smoke() {
  const assets = join(web, ".cloudflare/output/v1/workers/default/assets")
  const html = await (await get(origin + "/login")).text()
  assert(html.includes("<title>Privé</title>"))
  const paths = readFileSync(join(assets, "index.html"), "utf8").match(/\/assets\/[\w.-]+\.(?:js|css)/g)
  assert(paths && paths.length >= 2)
  for (const path of paths) {
    assert(html.includes(path), "Old client still being served")
    assert(
      Buffer.from(await (await get(origin + path)).arrayBuffer()).equals(readFileSync(join(assets, path))),
      "Asset mismatch",
    )
  }
  for (const host of [origin, legacy]) {
    assert.deepEqual(await (await get(host + "/trpc/healthCheck")).json(), { result: { data: "OK" } })
    assert.equal(await (await get(host + "/api/auth/get-session")).json(), null)
    await get(host + "/api/statement-attachments/export", 401)
  }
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
for (let attempt = 1; ; attempt++) {
  try {
    await smoke()
    break
  } catch (error) {
    if (attempt >= 12) throw error
    await sleep(5000)
  }
}
assert.equal(await current(worker, "prive.salon"), expected)
assert.equal(await current("prive-admin-server-prod", "api.prive.salon"), api)
await checkVersion(expected, db.id)
console.log(`Verified unified Worker ${expected} and rollback API ${api}`)
