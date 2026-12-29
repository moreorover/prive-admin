import { spawnSync } from "node:child_process"
import { createHash, randomUUID } from "node:crypto"
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, expect, it, vi } from "vite-plus/test"
import { parse } from "yaml"

import ids from "../apps/web/d1.json" with { type: "json" }
import { previewPrefix, seedPreview } from "./d1-seed.ts"
import { copy, deletionOrder, importLocal, d1, migrateLocal, migrations } from "./d1-transfer.ts"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it("resets children before parents and rejects cycles", () => {
  const rows = [
    { name: "user", parent: null },
    { name: "session", parent: "user" },
  ]
  expect(deletionOrder(rows)).toEqual(["session", "user"])
  expect(() => deletionOrder([...rows, { name: "user", parent: "session" }])).toThrow()
})

it("applies the ordered SQL files exactly once with the CLI ledger", () => {
  const state = mkdtempSync(join(tmpdir(), "prive-cli-test-"))
  const db = { id: randomUUID(), local: true as const, state }
  try {
    const apply = () => migrateLocal(db, migrations, "cf_migrations")
    const names = readdirSync(migrations)
      .filter((file) => file.endsWith(".sql"))
      .sort()
    expect(apply()).toHaveLength(names.length)
    expect(apply()).toEqual([])
    expect(d1.query(db, "SELECT name FROM cf_migrations ORDER BY id")).toEqual(names.map((name) => ({ name })))
  } finally {
    rmSync(state, { recursive: true, force: true })
  }
}, 30000)

it("imports a local SQL file without altering D1 history and rolls back a failed reset", () => {
  const state = mkdtempSync(join(tmpdir(), "prive-test-"))
  const db = { id: randomUUID(), local: true as const, state }
  try {
    migrateLocal(db)
    const before = d1.query(db, "SELECT * FROM d1_migrations")
    importLocal(db, "CREATE TABLE sample(value TEXT); INSERT INTO sample VALUES('one;two');")
    expect(() => importLocal(db, "DELETE FROM sample; INSERT INTO missing VALUES('x');")).toThrow()
    expect(d1.query(db, "SELECT value FROM sample")).toEqual([{ value: "one;two" }])
    expect(d1.query(db, "SELECT * FROM d1_migrations")).toEqual(before)
    expect(d1.query(db, "SELECT name FROM sqlite_schema WHERE name GLOB '_copy_*'")).toEqual([])
  } finally {
    rmSync(state, { recursive: true, force: true })
  }
}, 30000)

it("uses data-only exports without copying migration history", async () => {
  vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "test")
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test")
  vi.spyOn(d1, "batch").mockReturnValue([[{ name: "id", type: "integer" }], []])
  vi.spyOn(d1, "query").mockImplementation((_, sql) => {
    if (sql.includes("ORDER BY name")) return [{ name: "users", parent: null }]
    if (sql.includes("foreign_key_check")) return []
    return [{ value: "1" }]
  })
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url.endsWith("/export")) {
      expect(JSON.parse(String(options?.body)).dump_options).toEqual({ tables: ["users"], no_schema: true })
      return Response.json({
        success: true,
        result: { status: "complete", result: { signed_url: "https://test/download" } },
      })
    }
    if (url === "https://test/download") return new Response("INSERT INTO users VALUES(1);")
    if (url === "https://test/upload") {
      const sql = String(options?.body)
      expect(sql).toContain('DELETE FROM "users"')
      expect(sql).not.toContain("prod_copy_completed")
      expect(sql).not.toContain("migrations")
      return new Response(null, { headers: { etag: createHash("md5").update(sql).digest("hex") } })
    }
    const { action } = JSON.parse(String(options?.body))
    return Response.json({
      success: true,
      result: action === "init" ? { upload_url: "https://test/upload", filename: "dump" } : { status: "complete" },
    })
  })
  vi.stubGlobal("fetch", fetchMock)
  await copy({ id: "source" }, { id: "target" }, false)
  expect(fetchMock).toHaveBeenCalledTimes(5)
})

it("stops a mismatched copy before downloading or clearing data", async () => {
  vi.spyOn(d1, "query").mockReturnValue([{ name: "bank_statement_entry" }])
  vi.spyOn(d1, "batch")
    .mockReturnValueOnce([
      [
        { name: "id", type: "text" },
        { name: "is_internal", type: "integer" },
      ],
      [],
    ])
    .mockReturnValueOnce([[{ name: "id", type: "text" }], []])
  const request = vi.fn()
  vi.stubGlobal("fetch", request)
  await expect(copy({ id: "prod" }, { id: "dev" }, false)).rejects.toThrow("bank_statement_entry")
  expect(request).not.toHaveBeenCalled()
})

it("rejects all remote targets in the local migration helper", () => {
  for (const id of [ids.dev, randomUUID()]) {
    expect(() => migrateLocal({ id }, migrations, "cf_migrations")).toThrow("--local")
  }
})

const previewId = "11111111-2222-4333-8444-555555555555"

it("seeds dev data at the dev migration prefix and keeps later preview changes", async () => {
  vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "test")
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test")
  let marked = false
  const resolve = vi.spyOn(d1, "remote").mockImplementation((name) => {
    if (name === "prive-admin-preview-pr-42") return { id: previewId }
    if (name === "prive-admin-dev") return { id: "dev" }
    throw Error("Unexpected database")
  })
  const names = ["accounts", "users", "sessions", "passkey", "verifications", "two_factor"]
  vi.spyOn(d1, "batch").mockImplementation((_, sql) =>
    sql.map((stmt) => (stmt.includes("table_info") ? [{ name: "id", type: "integer" }] : [])),
  )
  vi.spyOn(d1, "query").mockImplementation((db, sql) => {
    if (sql.includes("FROM cf_migrations")) return [{ name: "0000_melodic_major_mapleleaf.sql" }]
    if (sql.includes("ORDER BY name")) return names.map((name) => ({ name }))
    if (sql.includes("foreign_key_check")) return []
    expect(db.id).toBe(previewId)
    return marked ? [{ status: "dev" }] : []
  })
  const request = vi.fn(async (url: string, options: RequestInit) => {
    if (url.endsWith("/dev/export")) {
      expect(JSON.parse(String(options.body)).dump_options).toEqual({ tables: ["accounts", "users"], no_schema: true })
      return Response.json({
        success: true,
        result: { status: "complete", result: { signed_url: "https://test/download" } },
      })
    }
    if (url === "https://test/download") return new Response("INSERT INTO users VALUES(1);")
    if (url === "https://test/upload") {
      const sql = String(options.body)
      expect(sql).toContain("INSERT INTO users")
      expect(sql).toContain("INSERT INTO _preview_seed_state")
      expect(sql).not.toContain("DELETE FROM")
      expect(sql).not.toContain("cf_migrations")
      return new Response(null, { headers: { etag: createHash("md5").update(sql).digest("hex") } })
    }
    expect(url.endsWith("/" + previewId + "/import")).toBe(true)
    if (JSON.parse(String(options.body)).action === "init")
      return Response.json({ success: true, result: { upload_url: "https://test/upload", filename: "dump" } })
    marked = true
    return Response.json({ success: true, result: { status: "complete" } })
  })
  vi.stubGlobal("fetch", request)
  const prefix = previewPrefix("42", previewId)!
  try {
    expect(readdirSync(prefix)).toEqual(["0000_melodic_major_mapleleaf.sql"])
  } finally {
    rmSync(prefix, { recursive: true, force: true })
  }
  await seedPreview("42", previewId)
  expect(previewPrefix("42", previewId)).toBeUndefined()
  await seedPreview("42", previewId)
  expect(request).toHaveBeenCalledTimes(5)
  expect(resolve.mock.calls.filter(([name]) => name === "prive-admin-dev")).toHaveLength(2)
})

it("stops before importing data if dev advances between prefix selection and seeding", async () => {
  vi.spyOn(d1, "remote").mockImplementation((name) => ({ id: name === "prive-admin-dev" ? "dev" : previewId }))
  vi.spyOn(d1, "query").mockImplementation((db, sql) =>
    sql.includes("FROM cf_migrations") && db.id === "dev" ? [{ name: "new.sql" }] : [],
  )
  const request = vi.fn()
  vi.stubGlobal("fetch", request)
  await expect(seedPreview("42", previewId)).rejects.toThrow("current dev migration prefix")
  expect(request).not.toHaveBeenCalled()
})

it("stops on an unreadable marker or changed PR database before accessing dev", async () => {
  const resolve = vi.spyOn(d1, "remote").mockReturnValue({ id: previewId })
  vi.spyOn(d1, "query").mockImplementation(() => {
    throw Error("unavailable")
  })
  expect(() => previewPrefix("42", previewId)).toThrow("unavailable")
  expect(() => previewPrefix("42", randomUUID())).toThrow("changed")
  await expect(seedPreview("42", previewId)).rejects.toThrow("unavailable")
  await expect(seedPreview("42", randomUUID())).rejects.toThrow("changed")
  expect(resolve).not.toHaveBeenCalledWith("prive-admin-dev")
})

it("preserves populated previews without a marker instead of importing dev rows", async () => {
  vi.spyOn(d1, "remote").mockImplementation((name) => ({ id: name === "prive-admin-dev" ? "dev" : previewId }))
  vi.spyOn(d1, "query").mockImplementation((_, sql) => {
    if (sql.includes("FROM cf_migrations")) return [{ name: "0000_melodic_major_mapleleaf.sql" }]
    if (sql.includes("ORDER BY name")) return [{ name: "users" }]
    return []
  })
  const batch = vi.spyOn(d1, "batch").mockImplementation((_, statements) =>
    statements.map((sql) => {
      if (sql.startsWith("SELECT 1")) return [{ value: 1 }]
      if (sql.startsWith("PRAGMA table_info")) return [{ name: "id", type: "integer" }]
      return []
    }),
  )
  const request = vi.fn()
  vi.stubGlobal("fetch", request)
  await seedPreview("42", previewId)
  expect(request).not.toHaveBeenCalled()
  expect(batch).toHaveBeenLastCalledWith({ id: previewId }, [
    expect.stringContaining("CREATE TABLE _preview_seed_state"),
    expect.stringContaining("'preserved'"),
  ])
})

// Exercise the actual Actions steps without providing credentials or invoking remote cf.
function workflow(file: string, env: NodeJS.ProcessEnv = {}) {
  const path = new URL(`../.github/workflows/cloudflare-${file}.yml`, import.meta.url)
  const { jobs } = parse(readFileSync(path, "utf8"))
  const step = (jobs.deploy ?? jobs.release).steps.find((s: { run?: string }) =>
    s.run?.includes("cf d1 migrations apply"),
  )
  expect(step).toMatchObject({ shell: "bash", "working-directory": "apps/web" })
  const stub = `
    vpx() {
      echo "$*" >&2
      [[ "\${2:-seed}" != "$FAIL" ]] || return 1
      echo "$RESULT"
    }
    vp() {
      echo "$*" >&2
      [[ "$5" != "$FAIL" ]] || return 1
      case "$4" in
        list) echo "$DATABASES" ;;
        raw) if [[ "$*" == *cf_migrations* ]]; then echo "$HISTORY"; else echo "$FK"; fi ;;
        migrations) echo "$PENDING" ;;
        *) return 99 ;;
      esac
    }
  `
  return spawnSync("bash", ["-eo", "pipefail", "-c", stub + step.run], {
    encoding: "utf8",
    cwd: new URL("../apps/web/", import.meta.url),
    env: {
      PATH: process.env.PATH,
      PREVIEW_DATABASE_ID: "preview",
      PENDING: "[]",
      DATABASES: JSON.stringify(Object.entries(ids).map(([stage, uuid]) => ({ name: "prive-admin-" + stage, uuid }))),
      HISTORY: '[{"success":true,"results":{"rows":[["0000_melodic_major_mapleleaf.sql"]]}}]',
      FK: '[{"success":true,"results":{"rows":[]}}]',
      ...env,
    },
  })
}

it.each(["dev", "prod"] as const)("checks the %s database and CLI ledger before applying SQL", (stage) => {
  const file = stage === "dev" ? "dev-deploy" : "prod-release"
  const args = ids[stage] + " --dir ../../packages/db/src/migrations --table cf_migrations"
  const result = workflow(file)
  expect(result.status).toBe(0)
  expect(result.stderr.trim().split("\n")).toEqual([
    `exec cf d1 list --name prive-admin-${stage}`,
    expect.stringContaining(`raw ${ids[stage]} --batch`),
    `exec cf d1 migrations apply ${args}`,
    `exec cf d1 migrations list ${args}`,
    expect.stringContaining("PRAGMA foreign_key_check"),
  ])
  for (const env of [
    { DATABASES: "[]" },
    { HISTORY: '[{"success":true,"results":{"rows":[["unknown.sql"]]}}]' },
    { HISTORY: '[{"success":true,"results":{"rows":[]}}]' },
  ]) {
    const failed = workflow(file, env)
    expect(failed.status).not.toBe(0)
    expect(failed.stderr).not.toContain("migrations apply")
  }
  for (const FAIL of ["apply", "list"]) expect(workflow(file, { FAIL }).status).not.toBe(0)
  for (const PENDING of ["", "[{}]", "null", "[] []"]) expect(workflow(file, { PENDING }).status).not.toBe(0)
  expect(workflow(file, { FK: '[{"success":true,"results":{"rows":[["users"]]}}]' }).status).not.toBe(0)
})

it("applies the dev prefix before seeding and skips both on subsequent previews", () => {
  const first = workflow("preview", { RESULT: "/tmp/prefix" })
  expect(first.status).toBe(0)
  const calls = first.stderr.trim().split("\n")
  expect(calls).toEqual([
    "../../scripts/d1-seed.ts --prefix",
    "exec cf d1 migrations apply preview --dir /tmp/prefix --table cf_migrations",
    "../../scripts/d1-seed.ts",
    "exec cf d1 migrations apply preview --dir ../../packages/db/src/migrations --table cf_migrations",
  ])
  const repeat = workflow("preview", { RESULT: "" })
  expect(repeat.status).toBe(0)
  expect(repeat.stderr.trim().split("\n")).toEqual([calls[0], calls[3]])
  for (const FAIL of ["--prefix", "apply", "seed"]) {
    const failed = workflow("preview", { FAIL, RESULT: "/tmp/prefix" })
    expect(failed.status).not.toBe(0)
    expect(failed.stderr).not.toContain("packages/db")
  }
})
