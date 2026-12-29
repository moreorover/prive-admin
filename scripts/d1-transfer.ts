import { createHash, randomUUID } from "node:crypto"
import { copyFileSync, readdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"

import { preview, previewDatabase } from "../apps/web/cloudflare.config.ts"
import { type Database, batch, migrateLocal, migrations, query, remote } from "./d1-client.ts"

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

async function download(db: Database, tables: string[]) {
  if (!tables.length) throw Error("No application tables to export")
  const result = await complete(db, "export", { output_format: "polling", dump_options: { no_schema: true, tables } })
  if (!result?.signed_url) throw Error("Missing D1 export URL")
  const response = await fetch(result.signed_url)
  if (!response.ok) throw Error("D1 export download failed")
  const sql = await response.text()
  if (!/^INSERT INTO /im.test(sql)) throw Error("Refusing to reset target from an empty export")
  return sql
}

async function upload(db: Database, sql: string) {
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
    query(db, `DROP TABLE IF EXISTS "${table}"`)
  }
}

// D1 authorizes PRAGMA statements but denies joins against pragma_foreign_key_list.
function tables(db: Database) {
  const names = query(
    db,
    `SELECT name FROM sqlite_schema WHERE type='table'
    AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name NOT GLOB '_copy_*'
    AND name NOT IN ('__alchemy_migrations','d1_migrations','cf_migrations','__drizzle_migrations','_preview_seed_state')
    ORDER BY name`,
  ).map(({ name }) => {
    if (typeof name !== "string" || !/^\w+$/.test(name)) throw Error("Unexpected table name")
    return name
  })
  const dependencies: ReturnType<typeof query> = []
  const columns = new Map<string, string>()
  for (let i = 0; i < names.length; i += 20) {
    const group = names.slice(i, i + 20)
    const result = batch(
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

export function deletionOrder(rows: ReturnType<typeof query>) {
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
  if (query(target, "PRAGMA foreign_key_check").length) throw Error("Foreign key violations after copy")
}

// A PR can introduce migrations that change the shape of the dev data.
// Replay only dev's applied prefix before importing, then let the normal preview migration step finish.
export function previewPrefix(number: string | undefined, id: string) {
  const target = previewTarget(number, id)
  if (seeded(target)) return
  const source = remote("prive-admin-dev")
  const applied = query(source, "SELECT name FROM cf_migrations ORDER BY id")
  const files = readdirSync(migrations)
    .filter((file) => file.endsWith(".sql"))
    .sort()
  if (!applied.length || applied.some((row, i) => row.name !== files[i]))
    throw Error("Dev migration history diverges from this PR")
  const dir = mkdtempSync(join(process.env.RUNNER_TEMP || tmpdir(), "preview-migrations-"))
  for (const file of files.slice(0, applied.length)) copyFileSync(join(migrations, file), join(dir, file))
  return dir
}

function previewTarget(number: string | undefined, id: string) {
  const target = remote(preview(number).storage)
  if (target.id !== previewDatabase(id)) throw Error("Preview database changed before seeding")
  return target
}

function seeded(target: Database) {
  if (!query(target, "SELECT name FROM sqlite_schema WHERE type='table' AND name='_preview_seed_state'").length)
    return false
  const rows = query(target, "SELECT status FROM _preview_seed_state")
  if (rows.length !== 1 || !["dev", "preserved"].includes(String(rows[0]?.status)))
    throw Error("Invalid preview seed state")
  if (query(target, "PRAGMA foreign_key_check").length) throw Error("Preview foreign key violations")
  return true
}

export async function seedPreview(number: string | undefined, id: string) {
  const target = previewTarget(number, id)
  if (seeded(target)) {
    console.log("Keeping existing preview data")
    return
  }
  const source = remote("prive-admin-dev")
  const ledger = "SELECT name FROM cf_migrations ORDER BY id"
  const dev = query(source, ledger)
  const applied = query(target, ledger)
  if (!dev.length || dev.some((row, i) => row.name !== applied[i]?.name))
    throw Error("Preview is missing the current dev migration prefix")
  const { order } = compatibleTables(source, target)
  const marker =
    "CREATE TABLE _preview_seed_state (status TEXT PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP);"
  // Never reset a populated preview that predates the seed marker.
  const occupied = batch(
    target,
    order.map((name) => `SELECT 1 FROM "${name}" LIMIT 1`),
  )
  if (occupied.some((rows) => rows.length)) {
    batch(target, [marker, "INSERT INTO _preview_seed_state(status) VALUES ('preserved')"])
    console.log("Preserved existing unmarked preview data")
    return
  }
  const excluded = new Set(["sessions", "verifications", "passkey", "two_factor"])
  const dump = await download(
    source,
    order.toReversed().filter((name) => !excluded.has(name)),
  )
  // CREATE without IF NOT EXISTS guards against racing imports. No DELETE or schema reset.
  await upload(
    target,
    [
      "PRAGMA defer_foreign_keys=ON;",
      marker,
      dump,
      "UPDATE accounts SET access_token=NULL, refresh_token=NULL, id_token=NULL;",
      "INSERT INTO _preview_seed_state(status) VALUES ('dev');",
      "",
    ].join("\n"),
  )
  if (!seeded(target)) throw Error("Missing preview seed marker after import")
  console.log("Seeded preview from dev")
}
