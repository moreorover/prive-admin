// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vite-plus/test"

import { finishScrollRestoration } from "./use-scroll-restoration"

function viewport() {
  let y = 0
  let available = 0
  let resize = () => {}
  const disconnect = vi.fn<() => void>()
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback
      }
      observe() {}
      disconnect = disconnect
    },
  )
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => y)
  const scroll = vi.spyOn(window, "scrollTo").mockImplementation((options?: ScrollToOptions | number) => {
    if (typeof options === "object") y = Math.min(available, options.top ?? y)
  })
  return {
    scroll,
    disconnect,
    grow: (position: number) => {
      available = position
      resize()
    },
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it("finishes a clamped return as rows load and stops at the original position", () => {
  const { grow, scroll, disconnect } = viewport()
  finishScrollRestoration(526.5)
  grow(130)
  expect(scroll).toHaveBeenCalledWith({ top: 526.5, behavior: "instant" })
  expect(disconnect).not.toHaveBeenCalled()
  expect(window.scrollY).toBe(130)
  grow(600)
  expect(window.scrollY).toBe(526.5)
  expect(disconnect).toHaveBeenCalledOnce()
  grow(700)
  expect(scroll).toHaveBeenCalledTimes(2)
})
it.each(["wheel", "touchstart", "pointerdown", "keydown", "pagehide"])(
  "respects %s during a pending return",
  (event) => {
    const { grow, scroll } = viewport()
    finishScrollRestoration(500)
    window.dispatchEvent(new Event(event))
    grow(500)
    expect(scroll).not.toHaveBeenCalled()
  },
)
it("does not scroll a second time after the router restored the entry", () => {
  const { grow, scroll } = viewport()
  grow(120)
  window.scrollTo({ top: 120 })
  scroll.mockClear()
  expect(finishScrollRestoration(120)).toBeUndefined()
  grow(350)
  expect(scroll).not.toHaveBeenCalled()
})
it("abandons stale positions after navigation or when results stay shorter", () => {
  vi.useFakeTimers()
  const { grow, scroll } = viewport()
  const cancel = finishScrollRestoration(500)
  cancel?.()
  grow(200)
  finishScrollRestoration(450)
  vi.advanceTimersByTime(5000)
  grow(450)
  expect(scroll).not.toHaveBeenCalled()
})
