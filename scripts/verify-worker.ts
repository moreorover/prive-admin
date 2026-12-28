import assert from "node:assert/strict"
import { appendFileSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"

import { devOrigin } from "../apps/web/cloudflare.config.ts"
import { web } from "./cf.ts"

async function get(url: string, status = 200) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: "error" })
  assert.equal(response.status, status, `Unexpected response from ${url}`)
  return response
}

async function smoke(origin: string, legacy?: string) {
  const html = await (await get(origin + "/login")).text()
  assert(html.includes("<title>Privé</title>"))
  if (legacy) {
    const assets = join(web, ".cloudflare/output/v1/workers/default/assets")
    const paths = readFileSync(join(assets, "index.html"), "utf8").match(/\/assets\/[\w.-]+\.(?:js|css)/g)
    assert(paths && paths.length >= 2)
    for (const path of paths) {
      assert(html.includes(path), "Old client still being served")
      assert(
        Buffer.from(await (await get(origin + path)).arrayBuffer()).equals(readFileSync(join(assets, path))),
        "Asset mismatch",
      )
    }
  }
  for (const host of legacy ? [origin, legacy] : [origin]) {
    assert.deepEqual(await (await get(host + "/trpc/healthCheck")).json(), { result: { data: "OK" } })
    assert.equal(await (await get(host + "/api/auth/get-session")).json(), null)
    await get(host + "/api/statement-attachments/export", 401)
  }
}

export async function verifyWorker(origin: string, legacy?: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      await smoke(origin, legacy)
      break
    } catch (error) {
      if (attempt >= 12) throw error
      await sleep(5000)
    }
  }
}

export function reportDeployment(origin: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `url=${new URL(origin).origin}\n`)
}

if (import.meta.main) {
  assert.equal(process.argv[2], "dev")
  await verifyWorker(devOrigin)
  reportDeployment(devOrigin)
}
