import * as Cloudflare from "@alchemy.run/cloudflare"
import * as GitHub from "@alchemy.run/github"
import * as Alchemy from "alchemy"
import * as Output from "alchemy/Output"
import { Stage } from "alchemy/Stage"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as Redacted from "effect/Redacted"
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs"
import { join, resolve } from "node:path"

type CloudflareResourceNames = {
  database: string
  serverWorker: string
  uploadsBucket: string
  webWorker: string
}

const workerObservability = {
  enabled: true,
  headSamplingRate: 1,
  logs: {
    enabled: true,
    headSamplingRate: 1,
    invocationLogs: true,
    persist: true,
  },
  traces: {
    enabled: true,
    headSamplingRate: 1,
    persist: true,
  },
} as const

function requireEnv(name: string): string {
  const value = process.env[name]

  if (!value) {
    throw new Error(`${name} is required`)
  }

  return value
}

function cloudflareResourceNames(stage: string): CloudflareResourceNames {
  const normalizedStage = stage.replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase()

  return {
    database: `prive-admin-${normalizedStage}`,
    serverWorker: `prive-admin-server-${normalizedStage}`,
    uploadsBucket: `prive-admin-${normalizedStage}`,
    webWorker: `prive-admin-web-${normalizedStage}`,
  }
}

function syncAlchemyMigrations(): string {
  const sourceDir = resolve(process.cwd(), "packages/db/src/migrations")
  const targetDir = resolve(process.cwd(), ".tmp/alchemy-migrations")

  rmSync(targetDir, { force: true, recursive: true })
  mkdirSync(targetDir, { recursive: true })

  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".sql")) {
      copyFileSync(join(sourceDir, entry.name), join(targetDir, entry.name))
    }
  }

  return ".tmp/alchemy-migrations"
}

export default Alchemy.Stack(
  "prive-admin",
  {
    providers: Layer.mergeAll(Cloudflare.providers(), GitHub.providers()),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stage = yield* Stage
    const names = cloudflareResourceNames(stage)
    if (names.database === "prive-admin-dev" || names.database === "prive-admin-prod")
      throw new Error("Cloudflare CLI owns D1 migrations. Do not deploy or destroy this Alchemy stack.")

    const db = yield* Cloudflare.D1.Database("database", {
      migrations: syncAlchemyMigrations(),
      name: names.database,
    })

    const uploadsBucket = yield* Cloudflare.R2.Bucket("uploads-bucket", {
      name: names.uploadsBucket,
    })

    const server = yield* Cloudflare.Worker("server-worker", {
      compatibility: {
        date: "2026-08-01",
        flags: ["nodejs_compat"],
      },
      env: {
        BETTER_AUTH_SECRET: Redacted.make(requireEnv("BETTER_AUTH_SECRET")),
        BETTER_AUTH_URL: requireEnv("BETTER_AUTH_URL"),
        CORS_ORIGIN: requireEnv("CORS_ORIGIN"),
        DB: db,
        NODE_ENV: requireEnv("NODE_ENV"),
        UPLOADS_BUCKET: uploadsBucket,
      },
      main: "./apps/server/src/index.ts",
      name: names.serverWorker,
      observability: workerObservability,
    })

    const serverUrl = Output.map(server.url, (url) => url ?? "")
    const webServerUrl = requireEnv("VITE_SERVER_URL")

    const web = yield* Cloudflare.Website.Vite("web-worker", {
      assets: {
        notFoundHandling: "single-page-application",
      },
      compatibility: {
        date: "2026-08-01",
      },
      env: {
        VITE_SERVER_URL: webServerUrl,
      },
      name: names.webWorker,
      observability: workerObservability,
      rootDir: "./apps/web",
    })

    if (process.env.PR_NUMBER && process.env.GITHUB_REPOSITORY) {
      const [owner, repository] = process.env.GITHUB_REPOSITORY.split("/")

      if (owner && repository) {
        yield* GitHub.Comment("preview-comment", {
          body: Output.interpolate`
            Cloudflare preview deployed.

            Web: ${web.url}
            Server: ${serverUrl}
            Stage: ${stage}
            Commit: ${process.env.GITHUB_SHA ?? "local"}
          `,
          issueNumber: Number(process.env.PR_NUMBER),
          owner,
          repository,
        })
      }
    }

    return {
      serverUrl,
      stage,
      webUrl: web.url,
    }
  }),
)
