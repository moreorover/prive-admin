import { bindings, defineConfig } from "cf/config"

import databases from "./d1.json" with { type: "json" }

const origin = "http://localhost:3001"

export default defineConfig({
  worker: {
    name: "prive-admin-local",
    entrypoint: "../server/src/index.ts",
    compatibilityDate: "2026-08-01",
    compatibilityFlags: ["nodejs_compat"],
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
      NODE_ENV: bindings.text("development"),
    },
  },
})
