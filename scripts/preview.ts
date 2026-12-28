import { spawnSync } from "node:child_process"
import { createHmac } from "node:crypto"
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

import { worker } from "../apps/web/preview.ts"
import { previewResources } from "./preview-resources.ts"

const web = resolve(import.meta.dirname, "../apps/web")
function cf(...args: string[]) {
  const result = spawnSync(join(web, "node_modules/.bin/cf"), args, {
    cwd: web,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 16 * 1024 * 1024,
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    if (args[0] === "previews" && args[1] === "delete") {
      const { error } = JSON.parse(result.stderr)
      if (error?.status === 404 && error.errors?.[0]?.code === 10025) return
    }
    throw Error(result.stderr || "Cloudflare CLI failed")
  }
  return result.stdout.trim() ? JSON.parse(result.stdout) : undefined
}

const { pr, prepare, cleanup } = previewResources(process.env.PR_NUMBER, cf)
if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
  throw Error("Missing Cloudflare credentials")
switch (process.argv[2]) {
  case "deploy": {
    const secret = process.env.BETTER_AUTH_SECRET
    if (!secret) throw Error("Missing auth secret")
    delete process.env.BETTER_AUTH_SECRET
    process.env.PREVIEW_DATABASE_ID = await prepare()
    const dir = mkdtempSync(join(tmpdir(), "preview-"))
    try {
      const file = join(dir, "secrets.json")
      const key = createHmac("sha256", secret).update(`prive-admin:preview:${pr.name}`).digest("hex")
      writeFileSync(file, JSON.stringify({ BETTER_AUTH_SECRET: key }), { mode: 0o600 })
      const result = cf(
        "previews",
        "deploy",
        "--mode",
        "preview",
        "--preview-name",
        pr.name,
        "--worker",
        worker,
        "--secrets-file",
        file,
      )
      console.log(result)
      if (result?.preview_name !== pr.name || !result.preview_urls?.includes(pr.origin))
        throw Error("Unexpected preview name")
      if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `url=${pr.origin}\n`)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
    break
  }
  case "cleanup":
    cleanup()
    console.log(`Removed ${pr.name} preview and storage`)
    break
  default:
    throw Error("Expected deploy or cleanup")
}
