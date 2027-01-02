// @vitest-environment happy-dom
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { expect, it, vi } from "vite-plus/test"

import { NotificationRegion, notifications } from "./notifications"

vi.mock("./toast-region", () => {
  throw new Error("Offline")
})

it("keeps notices readable and dismissible when the toast chunk cannot load", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() => root.render(<NotificationRegion />))
    notifications.show({ color: "red", message: "Save failed" })
    notifications.show({ color: "yellow", message: "Try again" })
    const alert = () => host.querySelector('[role="alert"]')
    await expect.poll(() => alert()?.textContent).toContain("Save failed")
    flushSync(() => host.querySelector("button")!.click())
    await expect.poll(() => alert()?.textContent).toContain("Try again")
    flushSync(() => host.querySelector("button")!.click())
    expect(alert()).toBeNull()
  } finally {
    root.unmount()
    host.remove()
  }
})
