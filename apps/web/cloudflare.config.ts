import { bindings, defineConfig } from "cf/config"
import { existsSync } from "node:fs"

const localConfig = new URL("./.env.cloudflare.local", import.meta.url)
if (!process.env.GITHUB_ACTIONS && existsSync(localConfig)) process.loadEnvFile(localConfig)

export function setting(name: string) {
  const value = process.env[name]
  if (!value || !/^[a-z0-9][a-z0-9.-]*$/.test(value))
    throw Error(`Missing or invalid ${name}. Run vp run cloudflare:config for local builds.`)
  return value
}

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/

export function databaseId(stage: "dev" | "prod") {
  const id = setting("D1_DATABASE_ID_" + stage.toUpperCase())
  if (!uuid.test(id)) throw Error(`Invalid ${stage} database UUID`)
  return id
}

function devHost() {
  return `${setting("CLOUDFLARE_WORKER_DEV")}.${setting("CLOUDFLARE_WORKERS_DOMAIN")}`
}

export function preview(pr: string | undefined) {
  if (!pr || !/^[1-9]\d{0,14}$/.test(pr)) throw Error("Expected a positive PR number")
  const name = `pr-${pr}`
  return {
    name,
    storage: `${setting("PREVIEW_STORAGE_PREFIX")}-${name}`,
    origin: `https://${name}-${devHost()}`,
  }
}

export function previewDatabase(id: string | undefined) {
  if (!id || !uuid.test(id) || id === databaseId("dev") || id === databaseId("prod"))
    throw Error("Expected a dedicated preview database ID")
  return id
}

export default defineConfig(({ mode, isPreview }) => {
  if (Boolean(isPreview) !== (mode === "preview")) throw Error("Use cf previews deploy --mode preview")
  const pr = isPreview ? preview(process.env.PR_NUMBER) : undefined
  if (mode && !["development", "dev", "preview", "prod"].includes(mode))
    throw Error("Unknown Worker mode. Use development, dev, preview or prod")
  const prod = mode === "prod"
  const deployed = prod || mode === "dev" || !!pr
  const productionDomain = prod ? setting("PRODUCTION_DOMAIN") : undefined
  const origin = productionDomain
    ? `https://${productionDomain}`
    : (pr?.origin ?? (deployed ? `https://${devHost()}` : "http://localhost:3001"))

  return {
    worker: {
      name: prod
        ? setting("CLOUDFLARE_WORKER_PROD")
        : deployed
          ? setting("CLOUDFLARE_WORKER_DEV")
          : "prive-admin-local",
      entrypoint: prod ? "../server/src/production.ts" : "../server/src/index.ts",
      domains: productionDomain ? [productionDomain] : undefined,
      compatibilityDate: "2026-08-01",
      compatibilityFlags: ["nodejs_compat"],
      workersDev: deployed,
      observability: deployed
        ? {
            enabled: true,
            headSamplingRate: 1,
            logs: { enabled: true, headSamplingRate: 1, invocationLogs: true, persist: true },
            traces: { enabled: true, headSamplingRate: 1, persist: true },
          }
        : undefined,
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: ["/api", "/api/*", "/trpc", "/trpc/*"],
      },
      env: {
        DB: bindings.d1({
          id: pr ? previewDatabase(process.env.PREVIEW_DATABASE_ID) : databaseId(prod ? "prod" : "dev"),
        }),
        UPLOADS_BUCKET: bindings.r2({ name: pr?.storage ?? setting(prod ? "R2_BUCKET_PROD" : "R2_BUCKET_DEV") }),
        BETTER_AUTH_SECRET: bindings.secret(),
        BETTER_AUTH_URL: bindings.text(origin),
        CORS_ORIGIN: bindings.text(origin),
        NODE_ENV: bindings.text(deployed ? "production" : "development"),
      },
    },
  }
})
