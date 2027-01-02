import { useElementScrollRestoration, useLocation } from "@tanstack/react-router"
import { useEffect } from "react"

// The router's first scroll can be clamped while a route is still rendering its rows.
export function finishScrollRestoration(top: number) {
  if (top <= window.scrollY + 1 || typeof ResizeObserver === "undefined") return
  const controller = new AbortController()
  const observer = new ResizeObserver(() => {
    if (controller.signal.aborted) return
    window.scrollTo({ top, behavior: "instant" })
    if (window.scrollY + 1 >= top) stop()
  })
  const timeout = window.setTimeout(stop, 5000)
  function stop() {
    observer.disconnect()
    controller.abort()
    window.clearTimeout(timeout)
  }
  for (const event of ["pointerdown", "wheel", "touchstart", "keydown", "pagehide"]) {
    window.addEventListener(event, stop, { capture: true, passive: true, signal: controller.signal })
  }
  observer.observe(document.body)
  return stop
}

export function usePageScrollRestoration() {
  const key = useLocation({ select: (location) => location.state.__TSR_key || location.href })
  const hash = useLocation({ select: (location) => location.hash })
  const saved = useElementScrollRestoration({ getElement: () => window, getKey: () => key })
  const top = saved?.scrollY
  useEffect(() => {
    if (!hash && top) return finishScrollRestoration(top)
  }, [key, hash, top])
}
