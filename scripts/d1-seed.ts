import { copyFileSync, mkdtempSync, readdirSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { parseArgs } from "node:util"

import { preview, previewDatabase } from "../apps/web/cloudflare.config.ts"
import { type Database, d1, compatibleTables, download, migrations, upload } from "./d1-transfer.ts"

// A PR can introduce migrations that change the shape of the dev data.
// Replay only dev's applied prefix before importing, then let the normal preview migration step finish.
export function previewPrefix(number: string | undefined, id: string) {
  const target = previewTarget(number, id)
  if (seeded(target)) return
  const source = d1.remote("prive-admin-dev")
  const applied = d1.query(source, "SELECT name FROM cf_migrations ORDER BY id")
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
  const target = d1.remote(preview(number).storage)
  if (target.id !== previewDatabase(id)) throw Error("Preview database changed before seeding")
  return target
}

function seeded(target: Database) {
  if (!d1.query(target, "SELECT name FROM sqlite_schema WHERE type='table' AND name='_preview_seed_state'").length)
    return false
  const rows = d1.query(target, "SELECT status FROM _preview_seed_state")
  if (rows.length !== 1 || !["dev", "preserved"].includes(String(rows[0]?.status)))
    throw Error("Invalid preview seed state")
  if (d1.query(target, "PRAGMA foreign_key_check").length) throw Error("Preview foreign key violations")
  return true
}

export async function seedPreview(number: string | undefined, id: string) {
  const target = previewTarget(number, id)
  if (seeded(target)) {
    console.log("Keeping existing preview data")
    return
  }
  const source = d1.remote("prive-admin-dev")
  const ledger = "SELECT name FROM cf_migrations ORDER BY id"
  const dev = d1.query(source, ledger)
  const applied = d1.query(target, ledger)
  if (!dev.length || dev.some((row, i) => row.name !== applied[i]?.name))
    throw Error("Preview is missing the current dev migration prefix")
  const { order } = compatibleTables(source, target)
  const marker =
    "CREATE TABLE _preview_seed_state (status TEXT PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP);"
  // Never reset a populated preview that predates the seed marker.
  const occupied = d1.batch(
    target,
    order.map((name) => `SELECT 1 FROM "${name}" LIMIT 1`),
  )
  if (occupied.some((rows) => rows.length)) {
    d1.batch(target, [marker, "INSERT INTO _preview_seed_state(status) VALUES ('preserved')"])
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

if (import.meta.main) {
  const { values } = parseArgs({ options: { prefix: { type: "boolean" } } })
  if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
    throw Error("Missing Cloudflare credentials")
  const id = previewDatabase(process.env.PREVIEW_DATABASE_ID)
  if (values.prefix) console.log(previewPrefix(process.env.PR_NUMBER, id) ?? "")
  else await seedPreview(process.env.PR_NUMBER, id)
}
