import { spawnSync } from "node:child_process"
import { createHash, randomUUID } from "node:crypto"
import { mkdtempDisposableSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test"
import { parse } from "yaml"

import { seedPreview } from "./d1-seed.ts"
import { copy, deletionOrder, importLocal, d1, migrateLocal, migrations } from "./d1-transfer.ts"

const ids = { local: "22222222-2222-4333-8444-555555555555", prod: "33333333-2222-4333-8444-555555555555" }
beforeEach(() => {
  vi.stubEnv("D1_DATABASE_ID_LOCAL", ids.local)
  vi.stubEnv("D1_DATABASE_ID_PROD", ids.prod)
  vi.stubEnv("D1_DATABASE_NAME_PROD", "sample-prod")
  vi.stubEnv("R2_BUCKET_LOCAL", "sample-bucket")
  vi.stubEnv("PREVIEW_STORAGE_PREFIX", "sample-preview")
  vi.stubEnv("CLOUDFLARE_WORKER", "sample")
  vi.stubEnv("CLOUDFLARE_WORKERS_DOMAIN", "test.workers.dev")
})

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

it("copies application rows from production to local without replacing local migration history", async () => {
  using dir = mkdtempDisposableSync(join(tmpdir(), "prive-copy-test-"))
  const local = { id: ids.local, local: true as const, state: dir.path }
  importLocal(
    local,
    "CREATE TABLE sample(id INTEGER); INSERT INTO sample VALUES(1); CREATE TABLE cf_migrations(id INTEGER); INSERT INTO cf_migrations VALUES(7);",
  )
  const { query, batch } = d1
  vi.spyOn(d1, "query").mockImplementation((db, sql) => (db.local ? query(db, sql) : [{ name: "sample" }]))
  vi.spyOn(d1, "batch").mockImplementation((db, sql) =>
    db.local ? batch(db, sql) : [[{ name: "id", type: "INTEGER" }], []],
  )
  vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "test")
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test")
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === "https://test/download") return new Response("INSERT INTO sample VALUES(2);")
    expect(url.endsWith("/" + ids.prod + "/export")).toBe(true)
    expect(JSON.parse(String(options?.body)).dump_options).toEqual({ tables: ["sample"], no_schema: true })
    return Response.json({
      success: true,
      result: { status: "complete", result: { signed_url: "https://test/download" } },
    })
  })
  vi.stubGlobal("fetch", request)
  await copy({ id: ids.prod }, local, true)
  expect(request).not.toHaveBeenCalled()
  await copy({ id: ids.prod }, local, false)
  expect(query(local, "SELECT id FROM sample")).toEqual([{ id: 2 }])
  expect(query(local, "SELECT id FROM cf_migrations")).toEqual([{ id: 7 }])
}, 30000)

it("rejects remote targets before exporting production data", async () => {
  const request = vi.fn()
  vi.stubGlobal("fetch", request)
  await expect(copy({ id: ids.prod }, { id: randomUUID() }, false)).rejects.toThrow("Invalid copy direction")
  expect(request).not.toHaveBeenCalled()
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
  await expect(copy({ id: "prod" }, { id: "local", local: true }, false)).rejects.toThrow("bank_statement_entry")
  expect(request).not.toHaveBeenCalled()
})

it("rejects all remote targets in the local migration helper", () => {
  for (const id of [ids.local, randomUUID()]) {
    expect(() => migrateLocal({ id }, migrations, "cf_migrations")).toThrow("--local")
  }
})

const previewId = "11111111-2222-4333-8444-555555555555"

function previewFixture({ emptySchema = false } = {}) {
  vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "test")
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test")
  const prod = new DatabaseSync(":memory:")
  const target = new DatabaseSync(":memory:")
  prod.exec(`
    CREATE TABLE users(id INTEGER PRIMARY KEY, email TEXT NOT NULL);
    CREATE UNIQUE INDEX users_email_unique ON users(email);
    CREATE TABLE accounts(user_id INTEGER REFERENCES users(id), access_token TEXT, refresh_token TEXT, id_token TEXT);
    CREATE TABLE sessions(id INTEGER PRIMARY KEY);
    CREATE INDEX session_id ON sessions(id);
    CREATE TABLE verifications(id INTEGER);
    CREATE TABLE passkey(id INTEGER);
    CREATE TABLE two_factor(id INTEGER);
    CREATE TABLE d1_migrations(id INTEGER);
    CREATE TABLE cf_migrations(id INTEGER PRIMARY KEY, name TEXT, applied_at TEXT);
    INSERT INTO cf_migrations VALUES(1,'first.sql','2026-01-01');
  `)
  vi.spyOn(d1, "remote").mockImplementation((name) => {
    if (name === "sample-preview-pr-42") return { id: previewId }
    if (name === "sample-prod") return { id: "prod" }
    throw Error("Unexpected database")
  })
  vi.spyOn(d1, "query").mockImplementation((db, sql) => {
    const database = db.id === "prod" ? prod : target
    return database.prepare(sql).all() as ReturnType<typeof d1.query>
  })
  vi.spyOn(d1, "batch").mockImplementation((db, statements) => statements.map((sql) => d1.query(db, sql)))
  const request = vi.fn(async (url: string, options: RequestInit) => {
    if (url.endsWith("/prod/export")) {
      const optionsSent = JSON.parse(String(options.body)).dump_options
      if (optionsSent.no_data) expect(optionsSent).toEqual({ no_data: true })
      else expect(optionsSent).toEqual({ tables: ["accounts", "cf_migrations", "users"], no_schema: true })
      const signed_url = optionsSent.no_data ? "https://test/schema" : "https://test/download"
      return Response.json({ success: true, result: { status: "complete", result: { signed_url } } })
    }
    if (url === "https://test/schema") {
      if (emptySchema) return new Response("PRAGMA defer_foreign_keys=TRUE;")
      const objects = prod.prepare("SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL ORDER BY rowid").all()
      return new Response(objects.map((row) => row.sql + ";").join("\n"))
    }
    if (url === "https://test/download")
      return new Response(`INSERT INTO accounts VALUES(1,'access','refresh','id');
INSERT INTO cf_migrations VALUES(1,'first.sql','2026-01-01');
INSERT INTO users VALUES(1,'test');`)
    if (url === "https://test/upload") {
      const sql = String(options.body)
      target.exec("BEGIN;" + sql + "COMMIT;")
      return new Response(null, { headers: { etag: createHash("md5").update(sql).digest("hex") } })
    }
    expect(url.endsWith("/" + previewId + "/import")).toBe(true)
    if (JSON.parse(String(options.body)).action === "init")
      return Response.json({ success: true, result: { upload_url: "https://test/upload", filename: "dump" } })
    return Response.json({ success: true, result: { status: "complete" } })
  })
  vi.stubGlobal("fetch", request)
  return {
    prod,
    target,
    request,
    [Symbol.dispose]() {
      prod.close()
      target.close()
    },
  }
}

it("restores schema, constraints and migration history once while excluding authentication data", async () => {
  using fixture = previewFixture()
  const { prod, target, request } = fixture
  await seedPreview("42", previewId)
  const schema =
    "SELECT type,name,sql FROM sqlite_schema WHERE tbl_name NOT IN ('d1_migrations','_preview_seed_state') ORDER BY name"
  expect(target.prepare(schema).all()).toEqual(prod.prepare(schema).all())
  expect(target.prepare("SELECT * FROM cf_migrations").all()).toEqual(prod.prepare("SELECT * FROM cf_migrations").all())
  expect(target.prepare("SELECT * FROM sessions").all()).toEqual([])
  expect(target.prepare("SELECT * FROM accounts").get()).toEqual({
    user_id: 1,
    access_token: null,
    refresh_token: null,
    id_token: null,
  })
  expect(() => target.exec("INSERT INTO users VALUES(2,'test')")).toThrow("UNIQUE")
  expect(() => target.exec("INSERT INTO accounts(user_id) VALUES(2)")).toThrow("FOREIGN KEY")
  expect(() => target.exec("SELECT * FROM d1_migrations")).toThrow("no such table")
  expect(target.prepare("SELECT status FROM _preview_seed_state").get()).toEqual({ status: "prod" })
  target.exec("UPDATE users SET email='edited'")
  await seedPreview("42", previewId)
  expect(target.prepare("SELECT email FROM users").get()).toEqual({ email: "edited" })
  expect(request).toHaveBeenCalledTimes(7)
})

it("rejects an empty schema export before requesting data or importing", async () => {
  using fixture = previewFixture({ emptySchema: true })
  await expect(seedPreview("42", previewId)).rejects.toThrow("empty export")
  expect(fixture.request).toHaveBeenCalledTimes(2)
})

it("never marks an incomplete migration export as seeded", async () => {
  using fixture = previewFixture()
  fixture.prod.exec("INSERT INTO cf_migrations VALUES(2,'missing.sql','2026-01-02')")
  await expect(seedPreview("42", previewId)).rejects.toThrow("Incomplete preview migration history")
  await expect(seedPreview("42", previewId)).rejects.toThrow("Invalid preview seed state")
  expect(fixture.request).toHaveBeenCalledTimes(7)
})

it("stops before uploading if prod changes during export", async () => {
  using fixture = previewFixture()
  const query = d1.query
  vi.mocked(d1.batch).mockImplementationOnce((db, sql) => {
    const snapshot = sql.map((s) => query(db, s))
    fixture.prod.exec("INSERT INTO cf_migrations VALUES(2,'new.sql','2026-01-02')")
    return snapshot
  })
  await expect(seedPreview("42", previewId)).rejects.toThrow("changed during export")
  expect(fixture.request).toHaveBeenCalledTimes(4)
})

it("stops on an unreadable or changed PR database before accessing prod", async () => {
  const resolve = vi.spyOn(d1, "remote").mockReturnValue({ id: previewId })
  vi.spyOn(d1, "query").mockImplementation(() => {
    throw Error("unavailable")
  })
  await expect(seedPreview("42", previewId)).rejects.toThrow("unavailable")
  await expect(seedPreview("42", randomUUID())).rejects.toThrow("changed")
  expect(resolve).not.toHaveBeenCalledWith("sample-prod")
})

it("refuses unmarked databases even with migration history", async () => {
  using fixture = previewFixture()
  const { target, request } = fixture
  target.exec("CREATE TABLE users(id INTEGER); INSERT INTO users VALUES(5)")
  await expect(seedPreview("42", previewId)).rejects.toThrow("Unrecognized")
  target.exec("CREATE TABLE cf_migrations(id INTEGER); INSERT INTO cf_migrations VALUES(1)")
  await expect(seedPreview("42", previewId)).rejects.toThrow("Unrecognized")
  expect(target.prepare("SELECT * FROM users").get()).toEqual({ id: 5 })
  expect(() => target.prepare("SELECT * FROM _preview_seed_state")).toThrow("no such table")
  expect(request).not.toHaveBeenCalled()
})

it("preserves existing dev-seeded previews without reading production", async () => {
  using fixture = previewFixture()
  fixture.target.exec(`
    CREATE TABLE cf_migrations(id INTEGER);
    INSERT INTO cf_migrations VALUES(1);
    CREATE TABLE _preview_seed_state(status TEXT PRIMARY KEY);
    INSERT INTO _preview_seed_state VALUES('dev');
  `)
  await seedPreview("42", previewId)
  expect(d1.remote).not.toHaveBeenCalledWith("sample-prod")
  expect(fixture.request).not.toHaveBeenCalled()
})

it("rejects the retired preserved marker without modifying the preview", async () => {
  using fixture = previewFixture()
  const { target, request } = fixture
  target.exec(`
    CREATE TABLE cf_migrations(id INTEGER);
    INSERT INTO cf_migrations VALUES(1);
    CREATE TABLE _preview_seed_state(status TEXT PRIMARY KEY);
    INSERT INTO _preview_seed_state VALUES('preserved');
  `)
  await expect(seedPreview("42", previewId)).rejects.toThrow("Invalid preview seed state")
  expect(target.prepare("SELECT status FROM _preview_seed_state").get()).toEqual({ status: "preserved" })
  expect(request).not.toHaveBeenCalled()
})

it("blocks deployment if a marked preview has lost its migration history", async () => {
  using fixture = previewFixture()
  await seedPreview("42", previewId)
  fixture.target.exec("DELETE FROM cf_migrations")
  await expect(seedPreview("42", previewId)).rejects.toThrow("Missing preview migration history")
  expect(fixture.request).toHaveBeenCalledTimes(7)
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
      [[ "$FAIL" != seed ]]
    }
    vp() {
      echo "$*" >&2
      [[ "$5" != "$FAIL" ]]
    }
  `
  return spawnSync("bash", ["-eo", "pipefail", "-c", stub + step.run], {
    encoding: "utf8",
    cwd: new URL("../apps/web/", import.meta.url),
    env: {
      PATH: process.env.PATH,
      PREVIEW_DATABASE_ID: "preview",
      D1_DATABASE_ID_LOCAL: ids.local,
      D1_DATABASE_ID_PROD: ids.prod,
      ...env,
    },
  })
}

it("applies production migrations once and propagates CLI failures", () => {
  const file = "prod-release"
  const result = workflow(file)
  expect(result.status).toBe(0)
  expect(result.stderr.trim()).toBe(
    `exec cf d1 migrations apply ${ids.prod} --mode prod --dir ../../packages/db/src/migrations --table cf_migrations`,
  )
  expect(workflow(file, { FAIL: "apply" }).status).toBe(1)
})

it("seeds before a single migration run and stops on failure", () => {
  const result = workflow("preview")
  expect(result.status).toBe(0)
  expect(result.stderr.trim().split("\n")).toEqual([
    "../../scripts/d1-seed.ts",
    "exec cf d1 migrations apply preview --dir ../../packages/db/src/migrations --table cf_migrations",
  ])
  const failed = workflow("preview", { FAIL: "seed" })
  expect(failed.status).toBe(1)
  expect(failed.stderr).not.toContain("migrations apply")
  expect(workflow("preview", { FAIL: "apply" }).status).toBe(1)
})
