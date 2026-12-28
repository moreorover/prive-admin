import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempDisposableSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

import { productionOrigin, productionWorker } from "../apps/web/cloudflare.config.ts"

export const web = resolve(import.meta.dirname, "../apps/web")

// Pass only the Worker secret to --secrets-file. Never expose it to build plugins or other CLI commands.
export function cf(args: string[], secret?: string, outputPath?: string) {
  using dir = secret === undefined ? undefined : mkdtempDisposableSync(join(tmpdir(), "worker-"))
  if (dir) {
    if (!secret) throw Error("Missing auth secret")
    const file = join(dir.path, "secrets.json")
    writeFileSync(file, JSON.stringify({ BETTER_AUTH_SECRET: secret }), { mode: 0o600 })
    args = [...args, "--secrets-file", file]
  }
  const result = spawnSync(join(web, "node_modules/.bin/cf"), args, {
    cwd: web,
    env: {
      ...process.env,
      BETTER_AUTH_SECRET: undefined,
      NO_COLOR: "1",
      WRANGLER_OUTPUT_FILE_PATH: outputPath,
      WRANGLER_OUTPUT_FILE_DIRECTORY: undefined,
    },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 16 * 1024 * 1024,
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    if (args[0] === "previews" && args[1] === "delete") {
      const { error } = JSON.parse(result.stderr)
      if (error?.status === 404 && error.errors?.[0]?.code === 10025) return { stdout: "", stderr: "" }
    }
    throw Error(result.stderr || "Cloudflare CLI failed")
  }
  return { stdout: result.stdout, stderr: result.stderr }
}

export function cfJson(...args: string[]) {
  const { stdout } = cf(args)
  return stdout.trim() ? JSON.parse(stdout) : undefined
}

type Deployments = { deployments: { versions: { version_id: string; percentage: number }[] }[] }

export function activeVersion(name: string) {
  const target = name === productionWorker ? ["--mode", "prod"] : ["--worker", name]
  const { deployments } = cfJson("workers", "deployments", "list", ...target, "--per-page", "1") as Deployments
  const versions = deployments[0]?.versions
  assert(versions?.length === 1 && versions[0]?.percentage === 100, "Refusing to replace a traffic split")
  return versionId(versions[0].version_id)
}

function versionId(id: unknown) {
  assert(
    typeof id === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id),
    "Invalid Worker version ID",
  )
  return id
}

export function uploadProductionVersion(tag: string, secret: string) {
  using dir = mkdtempDisposableSync(join(tmpdir(), "worker-version-"))
  const output = join(dir.path, "upload.json")
  cf(["workers", "versions", "create", "--prebuilt", "--mode", "prod", "--tag", tag], secret, output)
  // cf 1.4 writes one JSON record for this command. Reject missing or ambiguous output.
  const record = JSON.parse(readFileSync(output, "utf8"))
  assert(
    record?.type === "version-upload" && record.version === 1 && record.worker_name === productionWorker,
    "Unexpected production upload record",
  )
  return versionId(record.version_id)
}

type Binding = { name: string; type: string; id?: string; database_id?: string; bucket_name?: string; text?: string }

export function checkProductionVersion(id: string, db: string, tag?: string) {
  const version = cfJson("workers", "versions", "get", id, "--mode", "prod")
  assert.equal(version?.id, id)
  if (tag) assert.equal(version.annotations?.["workers/tag"], tag)
  const rows: Binding[] = version.bindings
  assert(Array.isArray(rows) && new Set(rows.map((b) => b.name)).size === rows.length, "Invalid Worker bindings")
  const bindings = Object.fromEntries(rows.map((b) => [b.name, b]))
  const database = bindings.DB
  assert(database?.type === "d1" && (database.database_id ?? database.id) === db)
  if (database.id !== undefined) assert.equal(database.id, db)
  assert(bindings.UPLOADS_BUCKET?.type === "r2_bucket" && bindings.UPLOADS_BUCKET.bucket_name === "prive-admin-prod")
  assert.equal(bindings.BETTER_AUTH_SECRET?.type, "secret_text")
  for (const [name, value] of Object.entries({
    CORS_ORIGIN: productionOrigin,
    BETTER_AUTH_URL: productionOrigin,
    NODE_ENV: "production",
  })) {
    assert(bindings[name]?.type === "plain_text" && bindings[name].text === value, `Unexpected ${name} binding`)
  }
}
