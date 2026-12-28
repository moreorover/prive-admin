import { execFileSync, spawnSync } from "node:child_process"
import { resolve } from "node:path"

import { previewDatabase } from "../apps/web/cloudflare.config.ts"
import ids from "../apps/web/d1.json" with { type: "json" }

const web = resolve(import.meta.dirname, "../apps/web")

export const migrations = resolve(web, "../../packages/db/src/migrations")
export type Database = { id: string; local?: true; state?: string }
export const local: Database = { id: ids.dev, local: true }

// A missing CLI response must never be treated as an empty migration list.
function d1(...args: string[]) {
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

export function applyPreviewPrefix(id: string, dir: string) {
  d1("migrations", "apply", previewDatabase(id), "--dir", dir, "--table", "cf_migrations")
}

export function credentials(stage: "dev" | "prod") {
  const read = (field: string) =>
    execFileSync("op", ["read", `op://prive-admin/prive-admin-cloudflare-${stage}/cloudflare/${field}`], {
      encoding: "utf8",
    }).trim()
  process.env.CLOUDFLARE_ACCOUNT_ID ||= read("account-id")
  process.env.CLOUDFLARE_API_TOKEN ||= read("api-token")
}

export function remote(name: string): Database {
  const matches = d1("list", "--name", name).filter((row: { name: string }) => row.name === name)
  const id = matches[0]?.uuid
  if (matches.length !== 1 || typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id))
    throw Error(`Cannot resolve ${name}`)
  for (const stage of ["dev", "prod"] as const) {
    if ((name === `prive-admin-${stage}`) !== (id === ids[stage])) throw Error(`Unexpected database ID for ${name}`)
  }
  return { id }
}

function flags(db: Database) {
  return db.local ? ["--local", ...(db.state ? ["--persist-to", db.state] : [])] : []
}

type Row = Record<string, string | number | null>

export function batch(db: Database, statements: string[]): Row[][] {
  const response = d1("raw", db.id, ...flags(db), "--batch", JSON.stringify(statements.map((sql) => ({ sql }))))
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

export function query(db: Database, sql: string): Row[] {
  return batch(db, [sql])[0]!
}

export function migrate(db: Database, command: "apply" | "list" = "apply", dir = migrations, table = "d1_migrations") {
  if (!db.local && (db.id !== ids.dev || table !== "cf_migrations" || dir !== migrations)) {
    throw Error("Remote migrations require the pinned dev database, migration directory and cf_migrations table")
  }
  return d1("migrations", command, db.id, ...flags(db), "--dir", dir, "--table", table)
}

// Production always uses the pinned database and the CLI ledger. No target, table or SQL overrides.
export function productionMigrations(db: Database, command: "apply" | "list") {
  if (db.local || db.id !== ids.prod) throw Error("Expected the pinned production D1 database")
  return d1("migrations", command, ids.prod, "--dir", migrations, "--table", "cf_migrations")
}
