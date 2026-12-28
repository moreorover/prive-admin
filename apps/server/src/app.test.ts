import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { app } from "./app"

const auth = vi.hoisted(() => ({ handler: vi.fn(), api: { getSession: vi.fn() } }))
vi.mock("@prive-admin-tanstack/auth", () => ({ auth }))
vi.mock("@prive-admin-tanstack/env/server", () => ({ env: { CORS_ORIGIN: "https://admin.example" } }))

beforeEach(() => {
  vi.resetAllMocks()
  auth.api.getSession.mockResolvedValue(null)
})

describe("Worker routing", () => {
  it("serves plain text at the root", async () => {
    const response = await app.request("/")
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toContain("text/plain")
    expect(await response.text()).toBe("OK")
  })

  it("handles credentialed preflight before dispatching to tRPC", async () => {
    const response = await app.request("/trpc/notes.create", {
      method: "OPTIONS",
      headers: { Origin: "https://admin.example", "Access-Control-Request-Method": "POST" },
    })
    expect(response.status).toBe(204)
    expect(response.headers.get("access-control-allow-origin")).toBe("https://admin.example")
    expect(response.headers.get("access-control-allow-credentials")).toBe("true")
    expect(response.headers.get("access-control-allow-methods")).toContain("POST")
    expect(auth.api.getSession).not.toHaveBeenCalled()
  })

  it.each(["GET", "POST"])("forwards %s requests to Better Auth and preserves multiple cookies", async (method) => {
    const cookies = ["session=abc; HttpOnly", "data=xyz; HttpOnly"]
    const request = new Request("https://api.example/api/auth/session", { method })
    auth.handler.mockResolvedValue(new Response(null, { headers: cookies.map((value) => ["Set-Cookie", value]) }))
    const response = await app.request(request)
    expect(auth.handler).toHaveBeenCalledWith(request)
    expect(response.headers.getSetCookie()).toEqual(cookies)
  })

  it.each([
    ["POST", "/api/upload"],
    ["POST", "/api/statement-attachments/upload"],
    ["GET", "/api/statement-attachments/preview"],
    ["GET", "/api/statement-attachments/export"],
  ])("requires a session before parsing %s %s", async (method, path) => {
    const response = await app.request(path, { method })
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: "Unauthorized" })
  })

  it.each(["/api/authentic", "/trpcfoo", "/api/statement-attachments/unknown"])("leaves %s unmatched", async (path) => {
    expect((await app.request(path)).status).toBe(404)
    expect(auth.handler).not.toHaveBeenCalled()
    expect(auth.api.getSession).not.toHaveBeenCalled()
  })

  it("passes request headers to the session lookup for a tRPC batch", async () => {
    const session = { user: { id: "user-1" } }
    auth.api.getSession.mockResolvedValue(session)
    const request = new Request("https://api.example/trpc/healthCheck,session.current?batch=1", {
      headers: { Cookie: "session=abc" },
    })
    const response = await app.request(request)
    expect(auth.api.getSession).toHaveBeenCalledExactlyOnceWith({ headers: request.headers })
    expect(await response.json()).toEqual([{ result: { data: "OK" } }, { result: { data: session } }])
  })

  it("dispatches a batched POST to the protected tRPC mutation", async () => {
    const response = await app.request("/trpc/notes.create?batch=1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 0: {} }),
    })
    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject([{ error: { data: { code: "UNAUTHORIZED", path: "notes.create" } } }])
  })
})
