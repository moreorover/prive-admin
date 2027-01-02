// @vitest-environment happy-dom
import { createElement } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vite-plus/test"

import { useBankAttachmentExport } from "./bank-attachment-export-actions"

const zip = () => new Response("zip", { headers: { "Content-Type": "application/zip" } })
let root: ReturnType<typeof createRoot>
function setup() {
  let action!: ReturnType<typeof useBankAttachmentExport>
  function Probe() {
    action = useBankAttachmentExport()
    return null
  }
  root = createRoot(document.createElement("div"))
  flushSync(() => root.render(createElement(Probe)))
  return { action, feedback: () => action }
}
afterEach(() => {
  root.unmount()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("route-owned ZIP download", () => {
  it.each(["filtered-account", "explicit-picker-account"])("downloads a concrete %s and chosen month", async (id) => {
    const { action, feedback } = setup()
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response("zip", { headers: { "Content-Type": "application/zip" } }),
    )
    vi.stubGlobal("fetch", fetch)
    await action.onExport(id, new Date(2026, 9, 1))
    const [url, init] = fetch.mock.calls[0]!
    const params = new URL(String(url), "http://localhost").searchParams
    expect(params.get("bankAccountId")).toBe(id)
    expect(params.get("year")).toBe("2026")
    expect(params.get("month")).toBe("10")
    expect(init?.credentials).toBe("include")
    await expect.poll(() => feedback().archive?.name).toBe("bank-statements-2026-10.zip")
    expect(await feedback().archive?.blob.text()).toBe("zip")
    feedback().clearFeedback()
    await expect.poll(() => feedback().archive).toBeUndefined()
  })

  it("never requests an ambiguous export, even if a caller bypasses the picker", async () => {
    const { action, feedback } = setup()
    const fetch = vi.fn<() => void>()
    vi.stubGlobal("fetch", fetch)
    await action.onExport("", new Date(2026, 10, 1))
    await action.onExport("   ", new Date(2026, 10, 1))
    await action.onExport("a", new Date("invalid"))
    expect(fetch).not.toHaveBeenCalled()
    await expect.poll(() => feedback().error).toContain("Select a bank account")
  })

  it.each(["http", "network"])("reports %s errors without downloading an error body", async (failure) => {
    const { action, feedback } = setup()
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        if (failure === "network") throw new Error("Offline")
        return Response.json({ error: "Export unavailable" }, { status: 500 })
      }),
    )
    await action.onExport("a", new Date(2026, 10, 1))
    expect(feedback().archive).toBeUndefined()
    await expect.poll(() => feedback().error).toBe(failure === "network" ? "Offline" : "Export unavailable")
  })
})

it("ignores duplicate clicks while downloading and permits a retry after an HTTP failure", async () => {
  const { action, feedback } = setup()
  let finish!: (response: Response) => void
  const fetch = vi.fn<typeof globalThis.fetch>(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  vi.stubGlobal("fetch", fetch)
  const downloading = action.onExport("a", new Date(2026, 10, 1))
  await action.onExport("a", new Date(2026, 10, 1))
  expect(fetch).toHaveBeenCalledOnce()
  finish(new Response("Service unavailable", { status: 503 }))
  await downloading
  await expect.poll(() => feedback().error).toBe("Export failed (503)")
  fetch.mockResolvedValueOnce(zip())
  await action.onExport("a", new Date(2026, 10, 1))
  expect(fetch).toHaveBeenCalledTimes(2)
  await expect.poll(() => feedback().archive?.name).toBe("bank-statements-2026-11.zip")
})

it("never saves an HTML response or an interrupted archive", async () => {
  const { action, feedback } = setup()
  const interrupted = zip()
  vi.spyOn(interrupted, "blob").mockRejectedValue(new Error("stream failed"))
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockResolvedValueOnce(new Response("<html>")).mockResolvedValueOnce(interrupted),
  )
  await action.onExport("a", new Date())
  await expect.poll(() => feedback().error).toContain("did not return a ZIP")
  await action.onExport("a", new Date())
  await expect.poll(() => feedback().error).toContain("could not be completed")
  expect(feedback().archive).toBeUndefined()
})
