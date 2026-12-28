import { appendFileSync } from "node:fs"

import { cfJson } from "./cf.ts"
import { previewResources } from "./preview-resources.ts"

const { pr, prepare, cleanup } = previewResources(process.env.PR_NUMBER, cfJson)
if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
  throw Error("Missing Cloudflare credentials")
switch (process.argv[2]) {
  case "prepare": {
    if (!process.env.GITHUB_OUTPUT) throw Error("Missing GitHub Actions output file")
    const id = await prepare()
    appendFileSync(process.env.GITHUB_OUTPUT, `database=${id}\nname=${pr.name}\nurl=${pr.origin}\n`)
    break
  }
  case "cleanup":
    cleanup()
    console.log(`Removed ${pr.name} preview and storage`)
    break
  default:
    throw Error("Expected prepare or cleanup")
}
