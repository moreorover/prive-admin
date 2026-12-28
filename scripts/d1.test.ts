import { createHash, randomUUID } from "node:crypto"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, expect, it, vi } from "vite-plus/test"

import * as client from "./d1-client.ts"
import { reconcile } from "./d1-history.ts"
import { copy, deletionOrder, importLocal, seeded } from "./d1-transfer.ts"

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

it("does not interpret a failed marker query as permission to reseed", () => {
  vi.spyOn(client, "query").mockImplementation(() => {
    throw Error("unavailable")
  })
  expect(() => seeded({ id: "preview" })).toThrow("unavailable")
})

it("uses data-only exports and includes the preview marker in the same import", async () => {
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
      expect(sql).toContain("prod_copy_completed")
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
  await copy({ id: "source" }, { id: "preview" }, true, false)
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
  await expect(copy({ id: "prod" }, { id: "dev" }, false, false)).rejects.toThrow("bank_statement_entry")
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
