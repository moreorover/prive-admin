import { execFileSync, spawnSync } from "node:child_process"
import { createHash, randomUUID } from "node:crypto"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"
import { parseArgs } from "node:util"

import { databaseId, setting } from "../apps/web/cloudflare.config.ts"

const web = resolve(import.meta.dirname, "../apps/web")

export const migrations = resolve(web, "../../packages/db/src/migrations")
export type Database = { id: string; local?: true; state?: string }

// Reject missing or invalid JSON even when cf exits successfully.
function cf(...args: string[]) {
  const result = spawnSync(resolve(web, "node_modules/.bin/cf"), ["d1", ...args], {
    cwd: web,
    env: { ...process.env, BETTER_AUTH_SECRET: undefined, NO_COLOR: "1" },
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(result.stderr || "Cloudflare D1 command failed")
  return JSON.parse(result.stdout)
}

function credentials(stage: "dev" | "prod") {
  const read = (field: string) =>
    execFileSync("op", ["read", `op://prive-admin/prive-admin-cloudflare-${stage}/cloudflare/${field}`], {
      encoding: "utf8",
    }).trim()
  process.env.CLOUDFLARE_ACCOUNT_ID ||= read("account-id")
  process.env.CLOUDFLARE_API_TOKEN ||= read("api-token")
}

function remote(name: string): Database {
  const matches = cf("list", "--name", name).filter((row: { name: string }) => row.name === name)
  const id = matches[0]?.uuid
  if (matches.length !== 1 || typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id))
    throw Error(`Cannot resolve ${name}`)
  for (const stage of ["dev", "prod"] as const) {
    if ((name === setting("D1_DATABASE_NAME_" + stage.toUpperCase())) !== (id === databaseId(stage)))
      throw Error(`Unexpected database ID for ${name}`)
  }
  return { id }
}

function flags(db: Database) {
  return db.local ? ["--local", ...(db.state ? ["--persist-to", db.state] : [])] : []
}

type Row = Record<string, string | number | null>

function batch(db: Database, statements: string[]): Row[][] {
  const response = cf("raw", db.id, ...flags(db), "--batch", JSON.stringify(statements.map((sql) => ({ sql }))))
  if (!Array.isArray(response) || response.length !== statements.length) throw Error("Incomplete cf d1 raw response")
  return response.map((statement) => {
    const result = statement.results
    if (!statement.success || !Array.isArray(result?.rows) || !Array.isArray(result.columns))
      throw Error("Unexpected cf d1 raw response")
    return result.rows.map((row: unknown[]) =>
      Object.fromEntries(result.columns.map((key: string, i: number) => [key, row[i]])),
    )
  })
}

function query(db: Database, sql: string): Row[] {
  return batch(db, [sql])[0]!
}

export function migrateLocal(db: Database, dir = migrations, table = "d1_migrations") {
  if (!db.local) throw Error("Local migrations require --local")
  return cf("migrations", "apply", db.id, ...flags(db), "--dir", dir, "--table", table)
}

export const d1 = { remote, query, batch }

// cf 1.4 has no D1 bulk export/import commands. Use Cloudflare's polling API for SQL files.
async function request(db: Database, operation: "export" | "import", body: object) {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID
  if (db.local || !account) throw Error("Expected a remote database and account")
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${db.id}/${operation}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    },
  )
  const json = (await response.json()) as {
    success: boolean
    errors?: { code: number }[]
    result?: {
      success?: boolean
      status?: string
      at_bookmark?: string
      result?: { signed_url?: string }
      filename?: string
      upload_url?: string
    }
  }
  if (
    !response.ok ||
    !json.success ||
    !json.result ||
    json.result.success === false ||
    json.result.status === "error"
  ) {
    throw Error(`D1 ${operation} failed (HTTP ${response.status}, code ${json.errors?.[0]?.code ?? "unknown"})`)
  }
  return json.result
}

async function complete(db: Database, operation: "export" | "import", initial: object) {
  let result = await request(db, operation, initial)
  for (let i = 0; result.status !== "complete"; i++) {
    if (i >= 600 || !result.at_bookmark) throw Error(`Cannot confirm D1 ${operation}. Check status before retrying.`)
    await sleep(1000)
    const options = operation === "export" ? { output_format: "polling" } : { action: "poll" }
    result = await request(db, operation, { ...options, current_bookmark: result.at_bookmark })
  }
  return result.result
}

export async function download(db: Database, tables: "schema" | string[]) {
  if (!tables.length) throw Error("No application tables to export")
  const dump_options = tables === "schema" ? { no_data: true } : { no_schema: true, tables }
  const result = await complete(db, "export", { output_format: "polling", dump_options })
  if (!result?.signed_url) throw Error("Missing D1 export URL")
  const response = await fetch(result.signed_url)
  if (!response.ok) throw Error("D1 export download failed")
  const sql = await response.text()
  const expected = tables === "schema" ? /^CREATE TABLE /im : /^INSERT INTO /im
  if (!expected.test(sql)) throw Error("Refusing to reset target from an empty export")
  return sql
}

export async function upload(db: Database, sql: string) {
  const body = Buffer.from(sql)
  const etag = createHash("md5").update(body).digest("hex")
  const { upload_url, filename } = await request(db, "import", { action: "init", etag })
  if (!filename) throw Error("Missing D1 import filename")
  if (upload_url) {
    const response = await fetch(upload_url, { method: "PUT", body })
    if (!response.ok || response.headers.get("etag")?.replaceAll('"', "") !== etag)
      throw Error("D1 upload verification failed")
  }
  await complete(db, "import", { action: "ingest", filename, etag })
}

// Keep data out of argv and out of d1_migrations. A single local migration batches reset and inserts.
export function importLocal(db: Database, sql: string) {
  if (!db.local) throw Error("Local import requires --local")
  const dir = mkdtempSync(join(tmpdir(), "prive-copy-"))
  const table = "_copy_" + randomUUID().replaceAll("-", "")
  try {
    writeFileSync(join(dir, "0001_import.sql"), sql, { mode: 0o600 })
    migrateLocal(db, dir, table)
  } finally {
    rmSync(dir, { recursive: true, force: true })
    d1.query(db, `DROP TABLE IF EXISTS "${table}"`)
  }
}

// D1 authorizes PRAGMA statements but denies joins against pragma_foreign_key_list.
function tables(db: Database) {
  const names = d1
    .query(
      db,
      `SELECT name FROM sqlite_schema WHERE type='table'
    AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name NOT GLOB '_copy_*'
    AND name NOT IN ('d1_migrations','cf_migrations','__drizzle_migrations','_preview_seed_state')
    ORDER BY name`,
    )
    .map(({ name }) => {
      if (typeof name !== "string" || !/^\w+$/.test(name)) throw Error("Unexpected table name")
      return name
    })
  const dependencies: Row[] = []
  const columns = new Map<string, string>()
  for (let i = 0; i < names.length; i += 20) {
    const group = names.slice(i, i + 20)
    const result = d1.batch(
      db,
      group.flatMap((name) => [`PRAGMA table_info('${name}')`, `PRAGMA foreign_key_list('${name}')`]),
    )
    for (const [j, name] of group.entries()) {
      const fields = result[2 * j]!
      if (!fields.length) throw Error(`No column information for ${name}`)
      columns.set(name, JSON.stringify(fields.map((f) => [f.name, f.type])))
      dependencies.push({ name, parent: null })
      for (const row of result[2 * j + 1]!) dependencies.push({ name, parent: row.table ?? null })
    }
  }
  return { order: deletionOrder(dependencies), columns }
}

export function deletionOrder(rows: Row[]) {
  const parents = new Map<string, Set<string>>()
  for (const { name, parent } of rows) {
    if (typeof name !== "string" || !/^\w+$/.test(name)) throw Error("Unexpected application table")
    if (!parents.has(name)) parents.set(name, new Set())
    if (typeof parent === "string" && name !== parent) parents.get(name)?.add(parent)
  }
  const visiting = new Set<string>()
  const ordered = new Set<string>()
  function visit(name: string) {
    if (ordered.has(name)) return
    if (visiting.has(name) || !parents.has(name)) throw Error(`Unresolved foreign keys at ${name}`)
    visiting.add(name)
    parents.get(name)?.forEach(visit)
    visiting.delete(name)
    ordered.add(name)
  }
  parents.forEach((_, name) => visit(name))
  return [...ordered].reverse()
}

function compatibleTables(source: Database, target: Database) {
  if (source.local || (!target.local && source.id === target.id)) throw Error("Invalid copy direction")
  const { order: names, columns: sourceColumns } = tables(source)
  const { order, columns: targetColumns } = tables(target)
  const mismatches = [...new Set([...names, ...order])].filter(
    (name) => sourceColumns.get(name) !== targetColumns.get(name),
  )
  if (!names.length || mismatches.length)
    throw Error("Align database schemas before copying. Incompatible tables: " + mismatches.join(", "))
  return { names, order }
}

export async function copy(source: Database, target: Database, dryRun: boolean) {
  const { names, order } = compatibleTables(source, target)
  console.log(
    `${dryRun ? "Dry run: " : ""}${names.length} tables from ${source.id} to ${target.local ? "local" : target.id}, ${order.length} target tables to reset`,
  )
  if (dryRun) return
  const dump = await download(source, names)
  const sql =
    ["PRAGMA defer_foreign_keys=ON;", ...order.map((name) => `DELETE FROM "${name}";`), dump].join("\n") + "\n"
  if (target.local) importLocal(target, sql)
  else await upload(target, sql)
  if (d1.query(target, "PRAGMA foreign_key_check").length) throw Error("Foreign key violations after copy")
}

if (import.meta.main) {
  const {
    values: { source, target, yes, "dry-run": dryRun = false },
  } = parseArgs({
    options: {
      source: { type: "string" },
      target: { type: "string" },
      yes: { type: "boolean" },
      "dry-run": { type: "boolean" },
    },
  })
  if (!yes && !dryRun) throw Error("Use --yes to overwrite target data")
  if ((source !== "prod" && source !== "dev") || (target !== "local" && !(source === "prod" && target === "dev"))) {
    throw Error("Allowed copies are prod to dev, prod to local, or dev to local")
  }
  const local: Database = { id: databaseId("dev"), local: true }
  credentials(source)
  if (target === "local" && !dryRun) migrateLocal(local)
  await copy(
    remote(setting("D1_DATABASE_NAME_" + source.toUpperCase())),
    target === "local" ? local : remote(setting("D1_DATABASE_NAME_DEV")),
    dryRun,
  )
}
