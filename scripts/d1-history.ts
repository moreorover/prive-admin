import { createHash, randomUUID } from "node:crypto"
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { isDeepStrictEqual } from "node:util"

import { type Database, migrate, migrations, productionMigrations, query, remote } from "./d1-client.ts"

const files = readdirSync(migrations)
  .filter((name) => name.endsWith(".sql"))
  .sort()
  .map((name) => ({
    name,
    hash: createHash("sha256")
      .update(readFileSync(join(migrations, name)))
      .digest("hex"),
  }))

type Entry = { name: string; hash: string }

export function reconcile(expected: Entry[], alchemy: ReturnType<typeof query>, tracked: ReturnType<typeof query>) {
  if (!alchemy.length || alchemy.length > expected.length || tracked.length > expected.length) {
    throw Error("History length mismatch. Check out the exact deployed revision before handover.")
  }
  for (const [i, file] of expected.slice(0, alchemy.length).entries()) {
    if (alchemy[i]?.name !== file.name || alchemy[i]?.hash !== file.hash)
      throw Error(`Alchemy mismatch at ${file.name}`)
  }
  for (const [i, row] of tracked.entries()) {
    if (row.name !== expected[i]?.name) throw Error(`D1 history diverges at ${expected[i]?.name}`)
  }
  return expected.slice(tracked.length, alchemy.length).map((file) => file.name)
}

function schema(db: Database) {
  return query(
    db,
    `SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL
    AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name NOT GLOB '_copy_*'
    AND tbl_name NOT IN ('__alchemy_migrations','cf_migrations','d1_migrations','__drizzle_migrations','_preview_seed_state')
    ORDER BY type,name`,
  )
}

// These deployments have Alchemy's five-column layout under the legacy D1 name.
// Never run even migrations list on a remote target: it can create a tracking table.
function history(db: Database) {
  const ledgers = query(
    db,
    "SELECT name FROM sqlite_schema WHERE type='table' AND name IN ('d1_migrations','__alchemy_migrations','cf_migrations')",
  ).map((r) => r.name)
  if (ledgers.includes("__alchemy_migrations") || !ledgers.includes("d1_migrations")) {
    throw Error("Unexpected ledger configuration. Inspect migration tables manually.")
  }
  const alchemy = query(db, "SELECT name,hash,applied_at FROM d1_migrations ORDER BY id")
  if (alchemy.some((row) => !row.applied_at)) throw Error("Missing historical application timestamp")
  const tracked = ledgers.includes("cf_migrations")
    ? query(db, "SELECT name,applied_at FROM cf_migrations ORDER BY id")
    : []
  if (tracked.some((row, i) => i < alchemy.length && row.applied_at !== alchemy[i]?.applied_at)) {
    throw Error("Baseline timestamps differ from Alchemy history")
  }
  const missing = reconcile(files, alchemy, tracked)
  return {
    legacy: alchemy.length,
    verified: Math.max(alchemy.length, tracked.length),
    missing,
    pending: files.slice(Math.max(alchemy.length, tracked.length)).map((f) => f.name),
  }
}

export function audit(target: Database): ReturnType<typeof history> & { databaseId: string }
export function audit(): { baselined: number; applied: string[]; pending: number }
export function audit(target?: Database) {
  const state = mkdtempSync(join(tmpdir(), "prive-history-"))
  try {
    const scratch: Database = { id: randomUUID(), local: true, state }
    if (!files.every((file) => /^[\w.-]+\.sql$/.test(file.name))) throw Error("Unexpected migration filename")
    const report = target ? history(target) : undefined
    const prefix = files.slice(0, report?.verified ?? files.length - 1)
    for (const file of prefix) copyFileSync(join(migrations, file.name), join(state, file.name))
    console.error(`Replaying ${prefix.length} migrations in a temporary local database`)
    migrate(scratch, "apply", state, "_copy_replay")
    if (target && report) {
      if (!isDeepStrictEqual(schema(target), schema(scratch)))
        throw Error("Schema differs from replay of applied files")
      if (query(target, "PRAGMA foreign_key_check").length) throw Error("Foreign key violations found")
      return { databaseId: target.id, ...report }
    }

    // Reproduce the pinned Alchemy layout. All writes below are confined to the scratch database.
    query(
      scratch,
      "CREATE TABLE d1_migrations(id INTEGER PRIMARY KEY,hash TEXT NOT NULL,created_at NUMERIC,name TEXT,applied_at TEXT)",
    )
    query(
      scratch,
      `INSERT INTO d1_migrations(name,hash,applied_at) VALUES ${prefix.map((f) => `('${f.name}','${f.hash}',CURRENT_TIMESTAMP)`).join(",")}`,
    )
    const legacy = query(scratch, "SELECT * FROM d1_migrations ORDER BY id")
    const before = history(scratch)
    migrate(scratch, "list", migrations, "cf_migrations")
    query(scratch, `INSERT INTO cf_migrations(name,applied_at) SELECT name,applied_at FROM d1_migrations ORDER BY id`)
    if (history(scratch).missing.length || migrate(scratch, "list", state, "cf_migrations").length)
      throw Error("Baseline verification failed")
    const applied = migrate(scratch, "apply", migrations, "cf_migrations")
    const after = history(scratch)
    if (
      after.pending.length ||
      after.missing.length ||
      applied.length !== 1 ||
      migrate(scratch, "apply", migrations, "cf_migrations").length ||
      !isDeepStrictEqual(legacy, query(scratch, "SELECT * FROM d1_migrations ORDER BY id"))
    ) {
      throw Error("Migration handover failed")
    }
    return { baselined: before.verified, applied: before.pending, pending: 0 }
  } finally {
    rmSync(state, { recursive: true, force: true })
  }
}

export function applyStage(stage: "dev" | "prod") {
  const db = remote("prive-admin-" + stage)
  const run = (command: "apply" | "list") =>
    stage === "prod" ? productionMigrations(db, command) : migrate(db, command, migrations, "cf_migrations")
  const report = audit(db)
  if (report.legacy !== 10 || report.missing.length) {
    throw Error(`${stage} requires a verified 0000–0009 Alchemy baseline in cf_migrations`)
  }
  const applied = run("apply")
  if (run("list").length) throw Error(`Pending ${stage} migrations after apply`)
  const after = history(db)
  if (after.legacy !== 10 || after.missing.length || after.pending.length)
    throw Error("Unexpected migration history after apply")
  if (applied.length) {
    const verified = audit(db)
    if (verified.pending.length) throw Error(`${stage} migration verification failed`)
  }
  return { applied, verified: after.verified }
}
