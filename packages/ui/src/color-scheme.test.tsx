// @vitest-environment happy-dom
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { expect, it } from "vite-plus/test"

import { ColorSchemeProvider, useColorScheme } from "./color-scheme"

it("keeps the appearance value stable until the selected scheme changes", () => {
  const values: ReturnType<typeof useColorScheme>[] = []
  function Reader() {
    values.push(useColorScheme())
    return null
  }
  const root = createRoot(document.createElement("div"))
  const render = () =>
    flushSync(() =>
      root.render(
        <ColorSchemeProvider>
          <Reader />
        </ColorSchemeProvider>,
      ),
    )
  try {
    render()
    const first = values.at(-1)!
    render()
    expect(values.at(-1)).toBe(first)
    const next = first.colorScheme === "dark" ? "light" : "dark"
    flushSync(() => first.setColorScheme(next))
    expect(values.at(-1)?.colorScheme).toBe(next)
    expect(document.documentElement.dataset.colorScheme).toBe(next)
  } finally {
    root.unmount()
    localStorage.removeItem("prive-color-scheme")
    delete document.documentElement.dataset.colorScheme
  }
})
