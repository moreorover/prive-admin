import { Miniflare } from "miniflare"
import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"

import {
  legacyDevHost,
  legacyDomain,
  productionDomain,
  productionOrigin as origin,
  productionWorker,
} from "../apps/web/cloudflare.config.ts"
import databases from "../apps/web/d1.json" with { type: "json" }

const output = resolve(import.meta.dirname, "../apps/web/.cloudflare/output/v1")
const root = JSON.parse(readFileSync(resolve(output, "config.json"), "utf8"))
assert.equal(root.producer.name, "@cloudflare/vite-plugin")
assert.match(root.producer.version, /^2\./)
assert.deepEqual(root.buildContext, { mode: "prod", isPreview: false })
assert.deepEqual(readdirSync(resolve(output, "workers")), ["default"])
const dir = resolve(output, "workers/default")
const worker = JSON.parse(readFileSync(resolve(dir, "worker.config.json"), "utf8"))
assert.equal(worker.name, productionWorker)
assert.deepEqual(worker.domains, [productionDomain])
assert.equal(worker.compatibilityDate, "2026-08-01")
assert.deepEqual(worker.compatibilityFlags, ["nodejs_compat"])
assert.notEqual(databases.prod, databases.dev)
const expectedBindings = {
  DB: { type: "d1", id: databases.prod },
  UPLOADS_BUCKET: { type: "r2", name: "prive-admin-prod" },
  BETTER_AUTH_SECRET: { type: "secret" },
  BETTER_AUTH_URL: { type: "text", value: origin },
  CORS_ORIGIN: { type: "text", value: origin },
  NODE_ENV: { type: "text", value: "production" },
}
// Do not include an unexpected literal secret in an assertion diff.
assert.ok(
  worker.env.BETTER_AUTH_SECRET?.type === "secret" && Object.keys(worker.env.BETTER_AUTH_SECRET).length === 1,
  "Expected a secret declaration without an embedded value",
)
assert.deepEqual(worker.env, expectedBindings)
assert.deepEqual(worker.assets, {
  notFoundHandling: "single-page-application",
  runWorkerFirst: ["/api", "/api/*", "/trpc", "/trpc/*"],
})

// Dispatch directly to local workerd. Never pass real resource IDs or secrets to the simulator.
const bundle = resolve(dir, "bundle")
const modules = Object.fromEntries(
  readdirSync(bundle, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".js"))
    .map((file) => [file, { type: "esm" as const, contents: readFileSync(resolve(bundle, file), "utf8") }]),
)
const mf = new Miniflare({
  cf: false,
  enableDevRegistry: false,
  telemetry: { enabled: false },
  workers: [
    {
      config: {
        name: "offline-prod-check",
        compatibilityDate: worker.compatibilityDate,
        compatibilityFlags: worker.compatibilityFlags,
        manifest: { mainModule: worker.manifest.mainModule, modulesRoot: bundle, modules },
        env: {
          DB: { type: "d1", id: "offline-db" },
          UPLOADS_BUCKET: { type: "r2", name: "offline-uploads" },
          BETTER_AUTH_SECRET: { type: "text", value: randomBytes(32).toString("hex") },
          BETTER_AUTH_URL: worker.env.BETTER_AUTH_URL,
          CORS_ORIGIN: worker.env.CORS_ORIGIN,
          NODE_ENV: worker.env.NODE_ENV,
        },
        assets: { ...worker.assets, directory: resolve(dir, "assets"), hasUserWorker: true },
      },
      dev: {
        outboundService: {
          type: "fetcher",
          handler: () => {
            throw Error("Unexpected outbound request")
          },
        },
      },
    },
  ],
})
try {
  const page = await mf.dispatchFetch(origin + "/login", {
    headers: { accept: "text/html", "sec-fetch-mode": "navigate" },
  })
  assert.equal(page.status, 200)
  const html = await page.text()
  assert.match(html, /<title>Privé<\/title>/)
  const script = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(script)
  const client = await mf.dispatchFetch(origin + script)
  assert.equal(client.status, 200)
  assert.match(client.headers.get("content-type") ?? "", /javascript/)
  await client.body?.cancel()
  const assets = resolve(dir, "assets")
  for (const file of readdirSync(assets, { recursive: true, encoding: "utf8" })) {
    if (file.endsWith(".js")) {
      const code = readFileSync(resolve(assets, file), "utf8")
      assert.ok(!code.includes(legacyDomain) && !code.includes(legacyDevHost), `Unexpected split API origin in ${file}`)
    }
  }
  const health = await mf.dispatchFetch(origin + "/trpc/healthCheck")
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { result: { data: "OK" } })
  const session = await mf.dispatchFetch(origin + "/api/auth/get-session")
  assert.equal(session.status, 200)
  assert.equal(await session.json(), null)
  assert.equal((await mf.dispatchFetch(origin + "/api/statement-attachments/export")).status, 401)
  assert.equal((await mf.dispatchFetch("https://version.example.workers.dev/trpc/healthCheck")).status, 404)
  console.log("Verified production build, SPA, API routes and alternate-host rejection locally")
} finally {
  await mf.dispose()
}
