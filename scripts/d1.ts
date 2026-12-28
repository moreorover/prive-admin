import { parseArgs } from "node:util"

import { credentials, local, migrate, remote } from "./d1-client.ts"
import { applyDev, audit } from "./d1-history.ts"
import { copy, seeded } from "./d1-transfer.ts"

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    source: { type: "string" },
    target: { type: "string" },
    "preview-db": { type: "string" },
    yes: { type: "boolean" },
    "dry-run": { type: "boolean" },
  },
})
const [command] = positionals
const { source, target, "preview-db": preview, "dry-run": dryRun = false } = values
if (positionals.length !== 1) throw Error("Expected one database command")

switch (command) {
  case "migrate-dev":
    if (Object.keys(values).length) throw Error("Dev migrations do not accept target overrides")
    credentials("dev")
    console.log(applyDev(remote("prive-admin-dev")))
    break
  case "migrate":
    console.log(migrate(local))
    break
  case "rehearse":
    console.log(audit())
    break
  case "audit":
    if (target !== "dev" && target !== "prod") throw Error("Specify --target dev or --target prod")
    credentials(target)
    console.log(audit(remote("prive-admin-" + target)))
    break
  case "seed": {
    if (!preview || !/^prive-admin-pr-[0-9]+$/.test(preview))
      throw Error("Expected --preview-db prive-admin-pr-<number>")
    credentials("dev")
    const db = remote(preview)
    if (seeded(db)) console.log("Preview already seeded")
    else await copy(remote("prive-admin-prod"), db, true, dryRun)
    break
  }
  case "copy":
    if (!values.yes && !dryRun) throw Error("Use --yes to overwrite target data")
    if ((source !== "prod" && source !== "dev") || (target !== "local" && !(source === "prod" && target === "dev"))) {
      throw Error("Allowed copies are prod to dev, prod to local, or dev to local")
    }
    credentials(source)
    if (target === "local" && !dryRun) migrate(local)
    await copy(remote("prive-admin-" + source), target === "local" ? local : remote("prive-admin-dev"), false, dryRun)
    break
  default:
    throw Error("Unknown database command")
}
