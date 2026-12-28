import { preview, previewDatabase, worker } from "../apps/web/preview.ts"
import { migrations } from "./d1-client.ts"

type Cli = (...args: string[]) => unknown
type Resource = { name: string; uuid?: string }

function exact(rows: unknown, name: string): Resource | undefined {
  if (!Array.isArray(rows) || rows.some((row) => typeof row?.name !== "string")) throw Error("Invalid resource list")
  const matches = rows.filter((row) => row.name === name)
  if (matches.length > 1) throw Error(`Ambiguous resource: ${name}`)
  return matches[0]
}

export function previewResources(number: string | undefined, cf: Cli) {
  const pr = preview(number)
  const name = pr.storage
  function database() {
    const row = exact(cf("d1", "list", "--name", name), name)
    return row && previewDatabase(row.uuid)
  }
  function bucket() {
    const result = cf("r2", "buckets", "list", "--name-contains", name, "--order", "name", "--direction", "asc") as {
      buckets: unknown
    }
    return exact(result.buckets, name)
  }

  function prepare() {
    let id = database()
    if (!id) {
      cf("d1", "create", "--name", name)
      id = database()
      if (!id) throw Error("Preview database missing after creation")
    }
    cf("d1", "migrations", "apply", id, "--dir", migrations, "--table", "cf_migrations")
    if (!bucket()) cf("r2", "buckets", "create", "--name", name)
    return id
  }

  function cleanup() {
    cf("previews", "delete", pr.name, "--worker", worker, "--force")
    const id = database()
    if (id) cf("d1", "delete", id, "--force")
    if (!bucket()) return
    // Re-read page one after each deletion. A cursor can skip keys in a changing bucket.
    let previous: string | undefined
    while (true) {
      const objects = cf("r2", "objects", "list", "--bucket-name", name, "--per-page", "50")
      if (!Array.isArray(objects) || objects.some((item) => typeof item?.key !== "string"))
        throw Error("Invalid R2 object list")
      if (!objects.length) break
      const keys = JSON.stringify(objects.map((item) => item.key))
      if (keys === previous) throw Error("R2 cleanup made no progress")
      cf("r2", "objects", "bulk-delete", "--bucket-name", name, "--body", keys, "--force")
      previous = keys
    }
    cf("r2", "buckets", "delete", name, "--force")
  }

  return { pr, prepare, cleanup }
}
