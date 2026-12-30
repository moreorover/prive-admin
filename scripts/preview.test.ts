import { spawnSync } from "node:child_process"
import { mkdtempDisposableSync, readFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, expect, it, vi } from "vite-plus/test"
import { parse } from "yaml"

import config, { preview, previewDatabase } from "../apps/web/cloudflare.config.ts"

const { jobs } = parse(readFileSync(new URL("../.github/workflows/cloudflare-preview.yml", import.meta.url), "utf8"))
const databases = { dev: "22222222-2222-4333-8444-555555555555", prod: "33333333-2222-4333-8444-555555555555" }
const settings = {
  PREVIEW_STORAGE_PREFIX: "test-preview",
  CLOUDFLARE_WORKER: "web-test",
  PRODUCTION_DOMAIN: "example.com",
  CLOUDFLARE_WORKERS_DOMAIN: "test.workers.dev",
  D1_DATABASE_ID_DEV: databases.dev,
  D1_DATABASE_ID_PROD: databases.prod,
  D1_DATABASE_NAME_DEV: "database-dev",
  D1_DATABASE_NAME_PROD: "database-prod",
  R2_BUCKET_DEV: "bucket-dev",
  R2_BUCKET_PROD: "bucket-prod",
}
for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value)
afterAll(() => vi.unstubAllEnvs())
const pr = preview("42")
const uuid = "11111111-2222-4333-8444-555555555555"
const database = { name: pr.storage, uuid }

// Execute the workflow's actual Bash with fixture responses. No credentials or live CLI calls.
function run(step: string, env: NodeJS.ProcessEnv = {}) {
  using dir = mkdtempDisposableSync(join(tmpdir(), "preview-test-"))
  const output = join(dir.path, "output")
  const stub = `
    exec 3>&2
    : > "$GITHUB_OUTPUT"
    vp() {
      echo "$*" >&3
      case "$*" in
        "exec cf d1 list "*) echo "$DATABASES" ;;
        "exec cf d1 create "*) echo "$CREATED" ;;
        "exec cf r2 buckets list "*) echo "$BUCKETS" ;;
        "exec cf r2 buckets create "*|"exec cf r2 buckets delete "*|"exec cf r2 objects bulk-delete "*) ;;
        "exec cf r2 objects list "*) head -1 "$PAGES"; tail -n +2 "$PAGES" > "$PAGES.next"; mv "$PAGES.next" "$PAGES" ;;
        "exec cf previews delete "*) echo "$ERROR" >&2; return 1 ;;
        *) return 99 ;;
      esac
    }
    printf '%s\\n' "$OBJECTS" > "$PAGES"
  `
  const result = spawnSync("bash", ["-eo", "pipefail", "-c", stub + step], {
    cwd: new URL("../apps/web/", import.meta.url),
    env: {
      ...settings,
      PATH: process.env.PATH,
      PR_NUMBER: "42",
      GITHUB_OUTPUT: output,
      GITHUB_EVENT_NAME: "pull_request",
      DATABASES: "[]",
      CREATED: JSON.stringify(database),
      BUCKETS: '{"buckets":[]}',
      PAGES: join(dir.path, "pages"),
      ...env,
    },
    timeout: 5000,
    encoding: "utf8",
  })
  if (result.error) throw result.error
  return { status: result.status, calls: result.stderr, output: readFileSync(output, "utf8") }
}

const prepare = jobs.deploy.steps.find((step: { id?: string }) => step.id === "prepare").run
const cleanup = jobs.cleanup.steps

it("keeps dev and PR previews on the same Worker with separate origins and storage", () => {
  vi.stubEnv("PR_NUMBER", "42")
  vi.stubEnv("PREVIEW_DATABASE_ID", uuid)
  const prod = config({ mode: "prod", isPreview: false }).worker
  const dev = config({ mode: "dev", isPreview: true }).worker
  const branch = config({ mode: "preview", isPreview: true }).worker
  for (const [worker, origin, id, bucket] of [
    [prod, "https://example.com", databases.prod, settings.R2_BUCKET_PROD],
    [dev, "https://dev-web-test.test.workers.dev", databases.dev, settings.R2_BUCKET_DEV],
    [branch, pr.origin, uuid, pr.storage],
  ] as const) {
    expect(worker.name).toBe(settings.CLOUDFLARE_WORKER)
    expect(worker.env).toMatchObject({
      DB: { id },
      UPLOADS_BUCKET: { name: bucket },
      BETTER_AUTH_URL: { value: origin },
      CORS_ORIGIN: { value: origin },
    })
  }
  expect(prod.domains).toEqual(["example.com"])
  expect(dev.domains).toBeUndefined()
  expect(branch.domains).toBeUndefined()
})

it("rejects regular deploys of preview modes and preview deploys of prod", () => {
  for (const mode of ["dev", "preview"]) expect(() => config({ mode, isPreview: false })).toThrow("cf previews deploy")
  expect(() => config({ mode: "prod", isPreview: true })).toThrow("cf previews deploy")
})

it("targets the fixed dev preview and only cleans up numbered previews", () => {
  const dev = parse(readFileSync(new URL("../.github/workflows/cloudflare-dev-deploy.yml", import.meta.url), "utf8"))
  const deploy = dev.jobs.deploy.steps.at(-1)
  expect(deploy.run).toContain("cf previews deploy --prebuilt --mode dev --preview-name dev")
  expect(deploy.run).not.toContain("cf deploy ")
  const deletion = cleanup.find((s: { name?: string }) => s.name === "Delete native preview")
  const result = run(deletion.run, { ERROR: JSON.stringify({ error: { status: 404, errors: [{ code: 10025 }] } }) })
  expect(result.calls).toContain("previews delete pr-42 --worker web-test --force")
})

it.each(["cloudflare-dev-deploy", "cloudflare-prod-release"])("%s preserves the existing auth secret", (name) => {
  const workflow = readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), "utf8")
  expect(workflow).not.toMatch(/BETTER_AUTH_SECRET|--secrets-file|mktemp/)
})

it("loads the preview signing key only for deployment", () => {
  const steps = jobs.deploy.steps
  const auth = steps.find((step: { id?: string }) => step.id === "preview_auth")
  expect(auth).toMatchObject({
    uses: "1password/load-secrets-action@v5",
    with: { "export-env": false },
    env: { BETTER_AUTH_SECRET: "op://prive-admin/prive-admin-cloudflare-preview/password" },
  })
  expect(steps.at(-1).env.BETTER_AUTH_SECRET).toBe("${{ steps.preview_auth.outputs.BETTER_AUTH_SECRET }}")
  expect(steps.at(-1).run).toContain('--secrets-file "$file"')
  expect(JSON.stringify(cleanup)).not.toContain("BETTER_AUTH_SECRET")
})

it.each(["", "0", "01", "-1", "prod", "42/../dev"])("rejects invalid PR %s before invoking cf", (number) => {
  expect(() => preview(number)).toThrow("positive PR")
  const result = run(prepare, { PR_NUMBER: number })
  expect(result.status).not.toBe(0)
  expect(result.calls).not.toContain("exec cf")
})

it("provisions only the exact PR name and reuses an existing database and bucket", () => {
  const created = run(prepare, { DATABASES: JSON.stringify([{ name: pr.storage + "0", uuid: databases.dev }]) })
  expect(created.status).toBe(0)
  expect(created.calls).toContain("d1 create --name " + pr.storage)
  expect(created.calls).toContain("r2 buckets create --name " + pr.storage)
  expect(created.output).toContain("database=" + uuid)
  expect(created.output).toContain("url=" + pr.origin)
  const existing = run(prepare, {
    DATABASES: JSON.stringify([database]),
    BUCKETS: JSON.stringify({ buckets: [{ name: pr.storage }] }),
  })
  expect(existing.status).toBe(0)
  expect(existing.calls).not.toContain("create")
  expect(existing.output).toContain("database=" + uuid)
})

it.each([databases.dev, databases.prod, "", undefined])("rejects unsafe D1 IDs on create and cleanup (%s)", (id) => {
  expect(() => previewDatabase(id)).toThrow("dedicated")
  const row = { name: pr.storage, uuid: id }
  expect(run(prepare, { CREATED: JSON.stringify(row) }).status).not.toBe(0)
  expect(run(prepare, { GITHUB_EVENT_NAME: "workflow_dispatch", DATABASES: JSON.stringify([row]) }).status).not.toBe(0)
})

it("stops before provisioning or deleting shared or unconfigured storage", () => {
  for (const env of [
    { R2_BUCKET_DEV: pr.storage },
    { R2_BUCKET_PROD: pr.storage },
    { D1_DATABASE_NAME_DEV: pr.storage },
    { D1_DATABASE_NAME_PROD: pr.storage },
    { PREVIEW_STORAGE_PREFIX: "" },
    { D1_DATABASE_ID_PROD: "" },
  ]) {
    const result = run(prepare, { ...env, GITHUB_EVENT_NAME: "workflow_dispatch" })
    expect(result.status).not.toBe(0)
    expect(result.calls).not.toContain("exec cf")
  }
})

it("rejects malformed, ambiguous or mismatched resource responses", () => {
  for (const fixture of [
    { DATABASES: "null" },
    { DATABASES: JSON.stringify([database, database]) },
    { CREATED: JSON.stringify({ ...database, name: pr.storage + "0" }) },
    { BUCKETS: "{}" },
  ]) {
    expect(run(prepare, fixture).status).not.toBe(0)
  }
})

it("never provisions on cleanup or matches another PR by prefix", () => {
  const other = { name: pr.storage + "0", uuid }
  const result = run(prepare, {
    GITHUB_EVENT_NAME: "workflow_dispatch",
    DATABASES: JSON.stringify([other]),
    BUCKETS: JSON.stringify({ buckets: [other] }),
  })
  expect(result.status).toBe(0)
  expect(result.calls).not.toContain("create")
  expect(result.output).toContain("database=\nbucket=0\n")
})

it("only accepts a missing preview as a successful retry", () => {
  const step = cleanup.find((s: { name?: string }) => s.name === "Delete native preview").run
  const missing = JSON.stringify({ error: { status: 404, errors: [{ code: 10025 }] } })
  expect(run(step, { ERROR: missing }).status).toBe(0)
  for (const error of [missing.replace("404", "403"), missing.replace("10025", "10026"), "", "network error"])
    expect(run(step, { ERROR: error }).status).not.toBe(0)
})

it("drains R2 in pages and stops if deletion makes no progress", () => {
  const step = cleanup.at(-1).run
  const page = '[{"key":"a/b"}]'
  const result = run(step, { OBJECTS: [page, '[{"key":"c"}]', "[]"].join("\n") })
  expect(result.status).toBe(0)
  for (const key of ["a/b", "c"])
    expect(result.calls).toContain(`bulk-delete --bucket-name ${pr.storage} --body ["${key}"]`)
  expect(result.calls).toContain("buckets delete " + pr.storage)
  const stuck = run(step, { OBJECTS: [page, page].join("\n") })
  expect(stuck.status).not.toBe(0)
  expect(stuck.calls).not.toContain("buckets delete")
})
