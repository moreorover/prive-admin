import { existsSync, mkdirSync, mkdtempDisposableSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, expect, it, vi } from "vite-plus/test"

import { productionOrigin, productionWorker } from "../apps/web/cloudflare.config.ts"
import { activeVersion, cf, cfJson, checkProductionVersion, uploadProductionVersion } from "./cf.ts"
import { verifyWorker } from "./verify-worker.ts"

const id = "11111111-2222-4333-8444-555555555555"
const spawn = vi.hoisted(() => vi.fn())
vi.mock("node:child_process", () => ({ spawnSync: spawn }))
vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn() }))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

it.each([0, 1])("disposes the private Worker secret file on CLI exit %i", (status) => {
  vi.stubEnv("BETTER_AUTH_SECRET", "parent")
  let file = ""
  spawn.mockImplementationOnce((_, args, options) => {
    expect(options.env.BETTER_AUTH_SECRET).toBeUndefined()
    expect(args.at(-2)).toBe("--secrets-file")
    file = args.at(-1)
    expect(statSync(file).mode & 0o777).toBe(0o600)
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ BETTER_AUTH_SECRET: "derived-$VALUE" })
    return { status, stderr: "upload failed", stdout: "" }
  })
  const run = () => cf(["previews", "deploy"], "derived-$VALUE")
  if (status) expect(run).toThrow("upload failed")
  else run()
  expect(file).toBeTruthy()
  expect(existsSync(file)).toBe(false)
})

it("ignores only a missing preview during deletion", () => {
  spawn.mockReturnValue({ status: 1, stderr: JSON.stringify({ error: { status: 404, errors: [{ code: 10025 }] } }) })
  expect(cfJson("previews", "delete", "pr-42")).toBeUndefined()
  expect(() => cfJson("d1", "delete", "unknown")).toThrow()
  spawn.mockReturnValue({ status: 1, stderr: JSON.stringify({ error: { status: 403 } }) })
  expect(() => cfJson("previews", "delete", "pr-42")).toThrow()
})

it("retries propagation then verifies the SPA, health, session and protected export", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(new Response("stale"))
    .mockResolvedValueOnce(new Response("<title>Privé</title>"))
    .mockResolvedValueOnce(Response.json({ result: { data: "OK" } }))
    .mockResolvedValueOnce(Response.json(null))
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
  vi.stubGlobal("fetch", request)
  await verifyWorker("https://example.test")
  expect(request.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
    "/login",
    "/login",
    "/trpc/healthCheck",
    "/api/auth/get-session",
    "/api/statement-attachments/export",
  ])
})

it("fails after twelve attempts if a protected export is public", async () => {
  const request = vi.fn(async (url: string) => {
    if (url.endsWith("/login")) return new Response("<title>Privé</title>")
    if (url.endsWith("/healthCheck")) return Response.json({ result: { data: "OK" } })
    return Response.json(null)
  })
  vi.stubGlobal("fetch", request)
  await expect(verifyWorker("https://example.test")).rejects.toThrow("Unexpected response")
  expect(request).toHaveBeenCalledTimes(48)
})

it("checks only the latest deployment and refuses split or incomplete traffic", () => {
  const version = { version_id: id, percentage: 100 }
  for (const versions of [[], [{ ...version, percentage: 50 }], [version, { ...version, version_id: "other" }]]) {
    spawn.mockReturnValueOnce({ status: 0, stdout: JSON.stringify({ deployments: [{ versions }] }) })
    expect(() => activeVersion()).toThrow("traffic split")
  }
  spawn.mockReturnValueOnce({ status: 0, stdout: JSON.stringify({ deployments: [{ versions: [version] }] }) })
  expect(activeVersion()).toBe(id)
  expect(spawn.mock.lastCall?.[1]).toEqual(["workers", "deployments", "list", "--mode", "prod", "--per-page", "1"])
})

const upload = { type: "version-upload", version: 1, worker_name: productionWorker, version_id: id }
const tag = "0123456789ab"

it("reads the private version upload record and removes it after use", () => {
  let path = ""
  spawn.mockImplementationOnce((_, args, options) => {
    path = options.env.WRANGLER_OUTPUT_FILE_PATH
    expect(args.slice(0, -2)).toEqual(["workers", "versions", "create", "--prebuilt", "--mode", "prod", "--tag", tag])
    writeFileSync(path, JSON.stringify(upload) + "\n")
    return { status: 0, stdout: "", stderr: "" }
  })
  expect(uploadProductionVersion(tag, "secret")).toBe(id)
  expect(existsSync(path)).toBe(false)
})

it.each([
  undefined,
  "invalid",
  JSON.stringify(upload) + "\n" + JSON.stringify(upload),
  JSON.stringify({ ...upload, worker_name: "other-worker" }),
  JSON.stringify({ ...upload, version_id: null }),
  JSON.stringify({ ...upload, type: "deploy" }),
  JSON.stringify({ ...upload, version_id: "invalid" }),
])("rejects missing or unexpected upload output even with a valid ID in logs (%s)", (output) => {
  spawn.mockImplementationOnce((_, _args, options) => {
    if (output !== undefined) writeFileSync(options.env.WRANGLER_OUTPUT_FILE_PATH, output)
    return { status: 0, stdout: `Worker Version ID: ${id}`, stderr: "" }
  })
  expect(() => uploadProductionVersion(tag, "secret")).toThrow()
})

const bindings = [
  { name: "DB", type: "d1", id: "pinned" },
  { name: "UPLOADS_BUCKET", type: "r2_bucket", bucket_name: "prive-admin-prod" },
  { name: "BETTER_AUTH_SECRET", type: "secret_text" },
  { name: "CORS_ORIGIN", type: "plain_text", text: productionOrigin },
  { name: "BETTER_AUTH_URL", type: "plain_text", text: productionOrigin },
  { name: "NODE_ENV", type: "plain_text", text: "production" },
]
const version = { id, annotations: { "workers/tag": tag }, bindings }

it("verifies the exact production version via cf", () => {
  spawn.mockReturnValueOnce({ status: 0, stdout: JSON.stringify(version) })
  checkProductionVersion(id, "pinned", tag)
  expect(spawn.mock.lastCall?.[1]).toEqual(["workers", "versions", "get", id, "--mode", "prod"])
})

it.each([
  { id: "wrong" },
  { annotations: {} },
  { bindings: undefined },
  { bindings: [...bindings, bindings[0]] },
  { bindings: [{ name: "DB", type: "d1", id: "other", database_id: "pinned" }, ...bindings.slice(1)] },
  ...bindings.map((row) => ({ bindings: bindings.filter((other) => other !== row) })),
])("rejects unexpected version metadata %#", (override) => {
  spawn.mockReturnValueOnce({ status: 0, stdout: JSON.stringify({ ...version, ...override }) })
  expect(() => checkProductionVersion(id, "pinned", tag)).toThrow()
})

it("checks production assets and API responses on the same origin and rejects stale bytes", async () => {
  using dir = mkdtempDisposableSync(join(tmpdir(), "worker-assets-"))
  const html = '<title>Privé</title><script src="/assets/app.js"></script><link href="/assets/app.css">'
  mkdirSync(join(dir.path, "assets"))
  writeFileSync(join(dir.path, "index.html"), html)
  writeFileSync(join(dir.path, "assets/app.js"), "js")
  writeFileSync(join(dir.path, "assets/app.css"), "css")
  const origin = "https://example.test"
  const request = vi.fn(async (url: string) => {
    const { origin: host, pathname } = new URL(url)
    expect(host).toBe(origin)
    if (pathname === "/login") return new Response(html)
    if (pathname === "/assets/app.js") return new Response("js")
    if (pathname === "/assets/app.css") return new Response("css")
    if (pathname === "/trpc/healthCheck") return Response.json({ result: { data: "OK" } })
    if (pathname === "/api/auth/get-session") return Response.json(null)
    if (pathname === "/api/statement-attachments/export") return new Response(null, { status: 401 })
    throw Error("Unexpected request")
  })
  vi.stubGlobal("fetch", request)
  await verifyWorker(origin, dir.path)
  expect(request).toHaveBeenCalledTimes(6)
  writeFileSync(join(dir.path, "assets/app.css"), "new css")
  await expect(verifyWorker(origin, dir.path)).rejects.toThrow("Asset mismatch")
})
