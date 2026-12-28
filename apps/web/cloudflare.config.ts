import { bindings, defineConfig } from "cf/config"

import databases from "./d1.json" with { type: "json" }

export const productionDomain = "prive.salon"
export const productionOrigin = `https://${productionDomain}`
export const legacyDomain = `api.${productionDomain}`
export const productionWorker = "prive-admin-web-prod"
export const legacyWorker = "prive-admin-server-prod"

const workersDomain = "moreorover.workers.dev"
export const legacyDevHost = `prive-admin-server-dev.${workersDomain}`
export const devWorker = "prive-admin-web-dev"
const devHost = `${devWorker}.${workersDomain}`
export const devOrigin = `https://${devHost}`

export function preview(pr: string | undefined) {
  if (!pr || !/^[1-9]\d{0,14}$/.test(pr)) throw Error("Expected a positive PR number")
  const name = `pr-${pr}`
  return {
    name,
    storage: `prive-admin-preview-${name}`,
    origin: `https://${name}-${devHost}`,
  }
}

export function previewDatabase(id: string | undefined) {
  if (!id || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id) || Object.values(databases).includes(id))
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
  const origin = prod ? productionOrigin : (pr?.origin ?? (deployed ? devOrigin : "http://localhost:3001"))

  return {
    worker: {
      name: prod ? productionWorker : deployed ? devWorker : "prive-admin-local",
      entrypoint: prod ? "../server/src/production.ts" : "../server/src/index.ts",
      domains: prod ? [productionDomain] : undefined,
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
          id: prod ? databases.prod : pr ? previewDatabase(process.env.PREVIEW_DATABASE_ID) : databases.dev,
        }),
        UPLOADS_BUCKET: bindings.r2({ name: prod ? "prive-admin-prod" : (pr?.storage ?? "prive-admin-dev") }),
        BETTER_AUTH_SECRET: bindings.secret(),
        BETTER_AUTH_URL: bindings.text(origin),
        CORS_ORIGIN: bindings.text(origin),
        NODE_ENV: bindings.text(deployed ? "production" : "development"),
      },
    },
  }
})
