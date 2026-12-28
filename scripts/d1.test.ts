import { createHash, randomUUID } from "node:crypto"
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, expect, it, vi } from "vite-plus/test"

import * as client from "./d1-client.ts"
import { applyStage, reconcile } from "./d1-history.ts"
import { copy, deletionOrder, importLocal, seedPreview } from "./d1-transfer.ts"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it("accepts only a frozen prefix and exact Alchemy hashes", () => {
  const files = [
    { name: "a.sql", hash: "a" },
    { name: "b.sql", hash: "b" },
  ]
  expect(reconcile(files, files.slice(0, 1), [])).toEqual(["a.sql"])
  expect(reconcile(files, files, [])).toEqual(["a.sql", "b.sql"])
  expect(reconcile(files, files, [{ name: "a.sql" }])).toEqual(["b.sql"])
  expect(reconcile(files, files, files)).toEqual([])
  expect(() => reconcile(files, files, [{ name: "b.sql" }])).toThrow("diverges")
  expect(() => reconcile(files, files.slice(1), [])).toThrow("mismatch")
  expect(() => reconcile(files, [{ name: "a.sql", hash: "edited" }, files[1]!], [])).toThrow("mismatch")
  expect(() => reconcile(files, files.toReversed(), [])).toThrow("mismatch")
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
    const apply = () => client.migrate(db, "apply", client.migrations, "cf_migrations")
    const names = readdirSync(client.migrations)
      .filter((file) => file.endsWith(".sql"))
      .sort()
    expect(apply()).toHaveLength(names.length)
    expect(apply()).toEqual([])
    expect(client.query(db, "SELECT name FROM cf_migrations ORDER BY id")).toEqual(names.map((name) => ({ name })))
  } finally {
    rmSync(state, { recursive: true, force: true })
  }
}, 30000)

it("imports a local SQL file without altering D1 history and rolls back a failed reset", () => {
  const state = mkdtempSync(join(tmpdir(), "prive-test-"))
  const db = { id: randomUUID(), local: true as const, state }
  try {
    client.migrate(db)
    const before = client.query(db, "SELECT * FROM d1_migrations")
    importLocal(db, "CREATE TABLE sample(value TEXT); INSERT INTO sample VALUES('one;two');")
    expect(() => importLocal(db, "DELETE FROM sample; INSERT INTO missing VALUES('x');")).toThrow()
    expect(client.query(db, "SELECT value FROM sample")).toEqual([{ value: "one;two" }])
    expect(client.query(db, "SELECT * FROM d1_migrations")).toEqual(before)
    expect(client.query(db, "SELECT name FROM sqlite_schema WHERE name GLOB '_copy_*'")).toEqual([])
  } finally {
    rmSync(state, { recursive: true, force: true })
  }
}, 30000)

it("uses data-only exports without copying migration history", async () => {
  vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "test")
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test")
  vi.spyOn(client, "batch").mockReturnValue([[{ name: "id", type: "integer" }], []])
  vi.spyOn(client, "query").mockImplementation((_, sql) => {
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
  vi.spyOn(client, "query").mockReturnValue([{ name: "bank_statement_entry" }])
  vi.spyOn(client, "batch")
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

it("accepts new cf entries after the frozen Alchemy prefix only in file order", () => {
  const files = [
    { name: "a.sql", hash: "a" },
    { name: "b.sql", hash: "b" },
    { name: "c.sql", hash: "c" },
  ]
  const frozen = files.slice(0, 1)
  expect(reconcile(files, frozen, files)).toEqual([])
  expect(() => reconcile(files, frozen, [files[0]!, files[2]!])).toThrow("diverges")
  expect(() => reconcile(files, frozen, [...files, { name: "unknown.sql" }])).toThrow("length")
})

it("refuses remote migration overrides outside the dev ledger", () => {
  expect(() => client.migrate({ id: "unrecognized" }, "apply", client.migrations, "cf_migrations")).toThrow(
    "pinned dev",
  )
  expect(() => client.migrate({ id: client.local.id })).toThrow("pinned dev")
  expect(() => client.migrate({ id: client.local.id }, "apply", "other", "cf_migrations")).toThrow("pinned dev")
})

const previewId = "11111111-2222-4333-8444-555555555555"

it("seeds dev data at the dev migration prefix and keeps later preview changes", async () => {
  vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "test")
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test")
  let marked = false
  const resolve = vi.spyOn(client, "remote").mockImplementation((name) => {
    if (name === "prive-admin-preview-pr-42") return { id: previewId }
    if (name === "prive-admin-dev") return { id: "dev" }
    throw Error("Unexpected database")
  })
  const names = ["accounts", "users", "sessions", "passkey", "verifications", "two_factor"]
  vi.spyOn(client, "batch").mockImplementation((_, sql) =>
    sql.map((stmt) => (stmt.includes("table_info") ? [{ name: "id", type: "integer" }] : [])),
  )
  vi.spyOn(client, "query").mockImplementation((db, sql) => {
    if (sql.includes("FROM cf_migrations")) return [{ name: "0000_melodic_major_mapleleaf.sql" }]
    if (sql.includes("ORDER BY name")) return names.map((name) => ({ name }))
    if (sql.includes("foreign_key_check")) return []
    expect(db.id).toBe(previewId)
    return marked ? [{ status: "dev" }] : []
  })
  const apply = vi.fn((dir: string) => {
    expect(readdirSync(dir)).toEqual(["0000_melodic_major_mapleleaf.sql"])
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
  await seedPreview("42", previewId, apply)
  await seedPreview("42", previewId, apply)
  expect(request).toHaveBeenCalledTimes(5)
  expect(apply).toHaveBeenCalledTimes(1)
  expect(resolve.mock.calls.flat()).toEqual([
    "prive-admin-preview-pr-42",
    "prive-admin-dev",
    "prive-admin-preview-pr-42",
  ])
})

it("stops on an unreadable marker or changed PR database before accessing dev", async () => {
  const resolve = vi.spyOn(client, "remote").mockReturnValue({ id: previewId })
  vi.spyOn(client, "query").mockImplementation(() => {
    throw Error("unavailable")
  })
  await expect(seedPreview("42", previewId, vi.fn())).rejects.toThrow("unavailable")
  await expect(seedPreview("42", randomUUID(), vi.fn())).rejects.toThrow("changed")
  expect(resolve).not.toHaveBeenCalledWith("prive-admin-dev")
})

it("preserves populated previews without a marker instead of importing dev rows", async () => {
  vi.spyOn(client, "remote").mockImplementation((name) => ({ id: name === "prive-admin-dev" ? "dev" : previewId }))
  vi.spyOn(client, "query").mockImplementation((_, sql) => {
    if (sql.includes("FROM cf_migrations")) return [{ name: "0000_melodic_major_mapleleaf.sql" }]
    if (sql.includes("ORDER BY name")) return [{ name: "users" }]
    return []
  })
  const batch = vi.spyOn(client, "batch").mockImplementation((_, statements) =>
    statements.map((sql) => {
      if (sql.startsWith("SELECT 1")) return [{ value: 1 }]
      if (sql.startsWith("PRAGMA table_info")) return [{ name: "id", type: "integer" }]
      return []
    }),
  )
  const request = vi.fn()
  vi.stubGlobal("fetch", request)
  await seedPreview("42", previewId, vi.fn())
  expect(request).not.toHaveBeenCalled()
  expect(batch).toHaveBeenLastCalledWith({ id: previewId }, [
    expect.stringContaining("CREATE TABLE _preview_seed_state"),
    expect.stringContaining("'preserved'"),
  ])
})

it("keeps the production migration path separate from dev and local databases", () => {
  for (const db of [client.local, { id: client.local.id }, { id: randomUUID() }]) {
    expect(() => client.productionMigrations(db, "apply")).toThrow("pinned production")
    expect(() => client.productionMigrations(db, "list")).toThrow("pinned production")
  }
})

it.each([true, false])(
  "requires a complete production baseline before any remote migration command (complete=%s)",
  (complete) => {
    const target = { id: "mock-production" }
    const tracked = readdirSync(client.migrations)
      .filter((file) => file.endsWith(".sql"))
      .sort()
      .map((name) => ({
        name,
        hash: createHash("sha256")
          .update(readFileSync(join(client.migrations, name)))
          .digest("hex"),
        applied_at: "2026-12-01 10:00:00",
      }))
    const resolve = vi.spyOn(client, "remote").mockReturnValue(target)
    vi.spyOn(client, "query").mockImplementation((_, sql) => {
      if (sql.includes("name IN ('d1_migrations'")) return [{ name: "d1_migrations" }, { name: "cf_migrations" }]
      if (sql.includes("FROM d1_migrations")) return tracked.slice(0, 10)
      if (sql.includes("FROM cf_migrations")) return complete ? tracked : tracked.slice(0, 9)
      return []
    })
    const localReplay = vi.spyOn(client, "migrate").mockReturnValue([])
    const prod = vi.spyOn(client, "productionMigrations").mockReturnValue([])
    if (complete) {
      expect(applyStage("prod")).toEqual({ applied: [], verified: tracked.length })
      expect(prod.mock.calls).toEqual([
        [target, "apply"],
        [target, "list"],
      ])
    } else {
      expect(() => applyStage("prod")).toThrow("baseline")
      expect(prod).not.toHaveBeenCalled()
    }
    expect(resolve).toHaveBeenCalledExactlyOnceWith("prive-admin-prod")
    expect(localReplay.mock.calls.every(([db]) => db.local)).toBe(true)
  },
)
