import { bindings, defineConfig } from "cf/config"

import databases from "./d1.json" with { type: "json" }

export default defineConfig(({ mode }) => {
  const deployed = mode === "dev"
  const origin = deployed ? "https://prive-admin-web-dev.moreorover.workers.dev" : "http://localhost:3001"

  return {
    worker: {
      name: deployed ? "prive-admin-web-dev" : "prive-admin-local",
      entrypoint: "../server/src/index.ts",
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
        DB: bindings.d1({ id: databases.dev }),
        UPLOADS_BUCKET: bindings.r2({ name: "prive-admin-dev" }),
        BETTER_AUTH_SECRET: bindings.secret(),
        BETTER_AUTH_URL: bindings.text(origin),
        CORS_ORIGIN: bindings.text(origin),
        NODE_ENV: bindings.text(deployed ? "production" : "development"),
      },
    },
  }
})
