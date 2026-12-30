import { isDeepStrictEqual } from "node:util"

import { preview, previewDatabase, setting } from "../apps/web/cloudflare.config.ts"
import { type Database, d1, download, upload } from "./d1-transfer.ts"

const history = "SELECT * FROM cf_migrations ORDER BY id"
const snapshot = [
  `SELECT name FROM sqlite_schema WHERE type='table'
    AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name NOT GLOB '_copy_*'
    AND name NOT IN ('sessions','verifications','passkey','two_factor','d1_migrations','__drizzle_migrations')
    ORDER BY name`,
  history,
  "SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL ORDER BY type, name",
]

async function seedEmptyDatabase(target: Database) {
  const source = d1.remote(setting("D1_DATABASE_NAME_PROD"))
  const before = d1.batch(source, snapshot)
  const [tables, applied] = before
  if (!tables?.length || !applied?.length) throw Error("Missing production schema or migration history")

  // Only an unfiltered schema dump includes indexes and empty auth tables.
  const schema = await download(source, "schema")
  const names = tables.map(({ name }) => String(name))
  const data = await download(source, names)
  if (!isDeepStrictEqual(before, d1.batch(source, snapshot)))
    throw Error("Production schema or migrations changed during export")

  const sql = `PRAGMA defer_foreign_keys=ON;
CREATE TABLE _preview_seed_state (status TEXT PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
${schema}
DROP TABLE IF EXISTS d1_migrations;
DROP TABLE IF EXISTS __drizzle_migrations;
${data}
UPDATE accounts SET access_token=NULL, refresh_token=NULL, id_token=NULL;
INSERT INTO _preview_seed_state(status) SELECT 'prod' WHERE (SELECT count(*) FROM cf_migrations) = ${applied.length};
`
  await upload(target, sql)
  return applied
}

export async function seedPreview(number: string | undefined, id: string | undefined) {
  const target = d1.remote(preview(number).storage)
  if (target.id !== previewDatabase(id)) throw Error("Preview database changed before seeding")
  const existing = d1.query(
    target,
    "SELECT type, name FROM sqlite_schema WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*'",
  )
  if (existing.length && !existing.some((row) => row.type === "table" && row.name === "_preview_seed_state"))
    throw Error("Unrecognized preview database")

  const expected = existing.length ? undefined : await seedEmptyDatabase(target)
  const [rows, applied, violations] = d1.batch(target, [
    "SELECT status FROM _preview_seed_state",
    history,
    "PRAGMA foreign_key_check",
  ])
  if (!applied?.length) throw Error("Missing preview migration history")
  if (expected && !isDeepStrictEqual(expected, applied)) throw Error("Incomplete preview migration history")
  // Existing dev-seeded previews retain their edits until PR cleanup.
  if (rows?.length !== 1 || !["prod", "dev"].includes(String(rows[0]?.status)))
    throw Error("Invalid preview seed state")
  if (violations?.length) throw Error("Preview foreign key violations")
}

if (import.meta.main) {
  if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
    throw Error("Missing Cloudflare credentials")
  await seedPreview(process.env.PR_NUMBER, process.env.PREVIEW_DATABASE_ID)
}
