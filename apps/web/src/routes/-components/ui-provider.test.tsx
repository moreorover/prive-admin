// @vitest-environment happy-dom
import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { UIProvider } from "@prive-admin-tanstack/ui/provider"
import { createAgent } from "@ui-sdk/react/agent"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { expect, it } from "vite-plus/test"

import { Appearance } from "./access-layout"

it("persists the selected theme and responds to preferences in another tab", () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() =>
      root.render(
        <UIProvider>
          <Appearance />
        </UIProvider>,
      ),
    )
    for (const scheme of ["light", "dark"]) {
      flushSync(() => host.querySelector("button")!.click())
      expect(document.documentElement.dataset.colorScheme).toBe(scheme)
      expect(localStorage.getItem("prive-color-scheme")).toBe(scheme)
    }
    flushSync(() => window.dispatchEvent(new StorageEvent("storage", { key: "prive-color-scheme", newValue: "light" })))
    expect(document.documentElement.dataset.colorScheme).toBe("light")
  } finally {
    root.unmount()
    host.remove()
    localStorage.removeItem("prive-color-scheme")
    delete document.documentElement.dataset.colorScheme
  }
})

it("shows a dismissible UI SDK error without taking focus from a form", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() =>
      root.render(
        <UIProvider>
          <input aria-label="Name" />
        </UIProvider>,
      ),
    )
    const input = host.querySelector("input")!
    input.focus()
    flushSync(() => notifications.show({ color: "red", message: "Save failed" }))
    await expect
      .poll(() => document.querySelector('[data-slot="toast"][data-type="error"]')?.textContent)
      .toContain("Save failed")
    expect(document.activeElement).toBe(input)
    const agent = createAgent()
    const result = await agent.act({ steps: [{ ref: "Save failed", action: "press", args: ["Dismiss"] }] })
    expect(result.ok).toBe(true)
    await expect.poll(() => document.querySelector('[data-slot="toast"]')).toBeNull()
  } finally {
    root.unmount()
    host.remove()
  }
})
