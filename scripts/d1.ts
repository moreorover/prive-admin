import { parseArgs } from "node:util"

import { previewDatabase } from "../apps/web/cloudflare.config.ts"
import { credentials, local, migrateLocal, remote } from "./d1-client.ts"
import { audit, checkStage } from "./d1-history.ts"
import { copy, previewPrefix, seedPreview } from "./d1-transfer.ts"

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    source: { type: "string" },
    target: { type: "string" },
    yes: { type: "boolean" },
    "dry-run": { type: "boolean" },
  },
})
const [command] = positionals
const { source, target, "dry-run": dryRun = false } = values
if (positionals.length !== 1) throw Error("Expected one database command")

switch (command) {
  case "preview-prefix":
  case "seed-preview": {
    if (Object.keys(values).length) throw Error("Preview seeding does not accept overrides")
    if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
      throw Error("Missing Cloudflare credentials")
    const id = previewDatabase(process.env.PREVIEW_DATABASE_ID)
    if (command === "preview-prefix") console.log(previewPrefix(process.env.PR_NUMBER, id) ?? "")
    else await seedPreview(process.env.PR_NUMBER, id)
    break
  }
  case "before-migrate":
  case "after-migrate": {
    if ((target !== "dev" && target !== "prod") || Object.keys(values).length !== 1)
      throw Error("Expected only --target dev or --target prod")
    if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
      throw Error("Missing Cloudflare credentials")
    const before = command === "before-migrate"
    const report = checkStage(target, before ? "before" : "after")
    // Actions captures only the audited database UUID before running cf.
    console.log(before ? report.databaseId : report)
    break
  }
  case "migrate":
    console.log(migrateLocal(local))
    break
  case "audit":
    if (target !== "dev" && target !== "prod") throw Error("Specify --target dev or --target prod")
    credentials(target)
    console.log(audit(remote("prive-admin-" + target)))
    break
  case "copy":
    if (!values.yes && !dryRun) throw Error("Use --yes to overwrite target data")
    if ((source !== "prod" && source !== "dev") || (target !== "local" && !(source === "prod" && target === "dev"))) {
      throw Error("Allowed copies are prod to dev, prod to local, or dev to local")
    }
    credentials(source)
    if (target === "local" && !dryRun) migrateLocal(local)
    await copy(remote("prive-admin-" + source), target === "local" ? local : remote("prive-admin-dev"), dryRun)
    break
  default:
    throw Error("Unknown database command")
}
