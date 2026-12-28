import { afterEach, describe, expect, it, vi } from "vite-plus/test"

import { apiUrl } from "./server-url"

describe("server URL helpers", () => {
  it("builds REST API URLs from the configured server origin", () => {
    expect(apiUrl("/api/statement-attachments/upload", "https://server.example")).toBe(
      "https://server.example/api/statement-attachments/upload",
    )
  })
})

describe("deployment API origin", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it.each(["dev", "prod", "preview", "development", "production"])(
    "selects the correct server in %s mode",
    async (mode) => {
      vi.stubEnv("MODE", mode)
      vi.stubEnv("VITE_SERVER_URL", "https://server.example")
      vi.resetModules()
      const { apiUrl } = await import("./server-url")
      expect(apiUrl("/api/auth")).toBe(mode === "production" ? "https://server.example/api/auth" : "/api/auth")
    },
  )
})
