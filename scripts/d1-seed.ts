import { isDeepStrictEqual } from "node:util"

import { preview, previewDatabase, setting } from "../apps/web/cloudflare.config.ts"
import { type Database, d1, download, upload } from "./d1-transfer.ts"

const marker = "CREATE TABLE _preview_seed_state (status TEXT PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP);"
const excluded = new Set(["sessions", "verifications", "passkey", "two_factor"])

// Filtered D1 exports omit indexes and the definitions of tables whose rows we exclude.
const schema = `SELECT type, name, sql FROM sqlite_schema WHERE sql IS NOT NULL
  AND tbl_name NOT GLOB 'sqlite_*' AND tbl_name NOT GLOB '_cf_*' AND tbl_name NOT GLOB '_copy_*'
  AND tbl_name NOT IN ('d1_migrations','__drizzle_migrations','_preview_seed_state')
  ORDER BY type, name`
const history = "SELECT * FROM cf_migrations ORDER BY id"

async function seedSql(source: Database) {
  const snapshot = d1.batch(source, [schema, history])
  const [objects, applied] = snapshot
  if (!objects?.length || !applied?.length) throw Error("Missing dev schema or migration history")
  const tables = objects
    .filter((row) => row.type === "table")
    .map((row) => String(row.name))
    .filter((name) => !excluded.has(name))
  const data = await download(source, tables)
  if (!isDeepStrictEqual(snapshot, d1.batch(source, [schema, history])))
    throw Error("Dev schema or migrations changed during export")
  const definitions = (type: string) => objects.filter((row) => row.type === type).map((row) => row.sql + ";")
  return [
    "PRAGMA defer_foreign_keys=ON;",
    marker,
    ...definitions("table"),
    ...definitions("index"),
    data,
    "UPDATE accounts SET access_token=NULL, refresh_token=NULL, id_token=NULL;",
    ...definitions("view"),
    ...definitions("trigger"),
    "INSERT INTO _preview_seed_state(status) VALUES ('dev');",
    "",
  ].join("\n")
}

function verify(target: Database) {
  const [rows, applied, violations] = d1.batch(target, [
    "SELECT status FROM _preview_seed_state",
    "SELECT 1 FROM cf_migrations LIMIT 1",
    "PRAGMA foreign_key_check",
  ])
  if (rows?.length !== 1 || !["dev", "preserved"].includes(String(rows[0]?.status)))
    throw Error("Invalid preview seed state")
  if (!applied?.length) throw Error("Missing preview migration history")
  if (violations?.length) throw Error("Preview foreign key violations")
}

export async function seedPreview(number: string | undefined, id: string) {
  const target = d1.remote(preview(number).storage)
  if (target.id !== previewDatabase(id)) throw Error("Preview database changed before seeding")
  const existing = d1.query(
    target,
    "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*'",
  )
  if (!existing.length) {
    // Creating the marker in the same import also prevents two initial seeds racing.
    const sql = await seedSql(d1.remote(setting("D1_DATABASE_NAME_DEV")))
    await upload(target, sql)
  } else if (!existing.some((row) => row.name === "_preview_seed_state")) {
    // Unmarked previews predate the seed workflow. Never overwrite an existing schema.
    if (!existing.some((row) => row.name === "cf_migrations")) throw Error("Unrecognized preview database")
    d1.batch(target, [marker, "INSERT INTO _preview_seed_state(status) VALUES ('preserved')"])
  }
  verify(target)
}

if (import.meta.main) {
  if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
    throw Error("Missing Cloudflare credentials")
  await seedPreview(process.env.PR_NUMBER, previewDatabase(process.env.PREVIEW_DATABASE_ID))
}
