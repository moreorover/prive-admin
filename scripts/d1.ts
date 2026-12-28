import { parseArgs } from "node:util"

import { previewDatabase } from "../apps/web/cloudflare.config.ts"
import { applyPreviewPrefix, credentials, local, migrate, remote } from "./d1-client.ts"
import { applyStage, audit } from "./d1-history.ts"
import { copy, seedPreview } from "./d1-transfer.ts"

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
  case "seed-preview": {
    if (Object.keys(values).length) throw Error("Preview seeding does not accept overrides")
    if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
      throw Error("Missing Cloudflare credentials")
    const id = previewDatabase(process.env.PREVIEW_DATABASE_ID)
    await seedPreview(process.env.PR_NUMBER, id, (dir) => applyPreviewPrefix(id, dir))
    break
  }
  case "migrate-dev":
    if (Object.keys(values).length) throw Error("Dev migrations do not accept target overrides")
    credentials("dev")
    console.log(applyStage("dev"))
    break
  case "migrate-prod":
    if (!values.yes || Object.keys(values).length !== 1)
      throw Error("Production migrations require --yes and no overrides")
    credentials("prod")
    console.log(applyStage("prod"))
    break
  case "migrate":
    console.log(migrate(local))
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
    if (target === "local" && !dryRun) migrate(local)
    await copy(remote("prive-admin-" + source), target === "local" ? local : remote("prive-admin-dev"), dryRun)
    break
  default:
    throw Error("Unknown database command")
}
