// @vitest-environment happy-dom
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { expect, it } from "vite-plus/test"

import { showToast, ToastRegionView } from "./toast-region"

it("updates repeated review notifications in place and keeps unrelated errors visible", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() => root.render(<ToastRegionView />))
    showToast({ id: "bank-review", message: "Marked as ignored", color: "yellow" })
    await expect.poll(() => document.body.textContent).toContain("Marked as ignored")
    showToast({ message: "Upload failed", color: "red" })
    showToast({ id: "bank-review", message: "Restored to pending", color: "green" })
    await expect.poll(() => document.body.textContent).toContain("Restored to pending")
    expect(document.body.textContent).not.toContain("Marked as ignored")
    expect(document.body.textContent).toContain("Upload failed")
    expect(document.querySelectorAll('[aria-label="Dismiss notification"]')).toHaveLength(2)
  } finally {
    root.unmount()
    host.remove()
  }
})
