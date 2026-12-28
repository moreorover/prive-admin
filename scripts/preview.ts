import { createHmac } from "node:crypto"

import { cf, cfJson } from "./cf.ts"
import { previewResources } from "./preview-resources.ts"
import { reportDeployment, verifyWorker } from "./verify-worker.ts"

const { pr, prepare, cleanup } = previewResources(process.env.PR_NUMBER, cfJson)
if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
  throw Error("Missing Cloudflare credentials")
switch (process.argv[2]) {
  case "deploy": {
    const secret = process.env.BETTER_AUTH_SECRET
    if (!secret) throw Error("Missing auth secret")
    delete process.env.BETTER_AUTH_SECRET
    process.env.PREVIEW_DATABASE_ID = await prepare()
    const key = createHmac("sha256", secret).update(`prive-admin:preview:${pr.name}`).digest("hex")
    const { stdout } = cf(["previews", "deploy", "--mode", "preview", "--preview-name", pr.name], key)
    const result = JSON.parse(stdout)
    console.log(result)
    if (result?.preview_name !== pr.name || !result.preview_urls?.includes(pr.origin))
      throw Error("Unexpected preview name")
    await verifyWorker(pr.origin)
    reportDeployment(pr.origin)
    break
  }
  case "cleanup":
    cleanup()
    console.log(`Removed ${pr.name} preview and storage`)
    break
  default:
    throw Error("Expected deploy or cleanup")
}
