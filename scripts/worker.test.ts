import { existsSync, readFileSync, statSync } from "node:fs"
import { afterEach, expect, it, vi } from "vite-plus/test"

import { cf, cfJson } from "./cf.ts"
import { verifyWorker } from "./verify-worker.ts"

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
