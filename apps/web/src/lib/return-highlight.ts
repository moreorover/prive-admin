import type { AnyRouter } from "@tanstack/react-router"

type RowOrigin = { id: string; focusHref?: string | null }

function clickedRow(event: MouseEvent): RowOrigin | undefined {
  if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (!(event.target instanceof Element)) return
  const link = event.target.closest('a[href^="/"]:not([target]):not([download]),button[data-return-row]')
  if (!link) return
  const id = link.closest<HTMLElement>("[data-return-row]")?.dataset.returnRow
  if (!id) return
  // Delegated pointer clicks also have detail zero, but their link is not focused.
  if (event.detail === 0 && document.activeElement === link) return { id, focusHref: link.getAttribute("href") }
  return { id }
}

function highlightRow({ id, focusHref }: RowOrigin) {
  let row: HTMLElement | undefined
  let timer: number
  const observer = new MutationObserver(findRow)
  function clear() {
    observer.disconnect()
    window.clearTimeout(timer)
    row?.removeAttribute("data-return-highlight")
  }
  function findRow() {
    row = Array.from(document.querySelectorAll<HTMLElement>("main [data-return-row]")).find(
      (element) => element.dataset.returnRow === id,
    )
    if (!row) return
    observer.disconnect()
    window.clearTimeout(timer)
    row.setAttribute("data-return-highlight", "")
    if (focusHref !== undefined && document.activeElement === document.body) {
      const target = row.matches("a, button")
        ? row
        : Array.from(row.querySelectorAll("a")).find((link) => link.getAttribute("href") === focusHref)
      target?.focus({ preventScroll: true })
    }
    timer = window.setTimeout(clear, 1800)
  }
  findRow()
  if (!row) {
    observer.observe(document.body, { childList: true, subtree: true })
    timer = window.setTimeout(clear, 5000)
  }
  return clear
}

export function installReturnHighlight(router: AnyRouter) {
  let pending: RowOrigin | null | undefined
  let clear: (() => void) | undefined
  function capture(event: MouseEvent) {
    pending = clickedRow(event) ?? null
  }
  document.addEventListener("click", capture, true)
  const unsubscribe = router.subscribe("onRendered", ({ fromLocation, toLocation }) => {
    const from = fromLocation?.state
    const to = toLocation.state
    const row = pending
    pending = undefined
    clear?.()
    if (!from || from.__TSR_index === to.__TSR_index) return
    const back = from.__TSR_index > to.__TSR_index
    const entry = back ? to : from
    if (!entry.__TSR_key) return
    const storageKey = "return-row:" + entry.__TSR_index
    const prefix = entry.__TSR_key + ":"
    try {
      if (back) {
        const saved = sessionStorage.getItem(storageKey)
        if (saved?.startsWith(prefix)) clear = highlightRow(JSON.parse(saved.slice(prefix.length)))
      } else if (row) sessionStorage.setItem(storageKey, prefix + JSON.stringify(row))
      else if (row === null) sessionStorage.removeItem(storageKey)
    } catch {
      // Storage can be disabled by the browser.
    }
  })
  return () => {
    clear?.()
    unsubscribe()
    document.removeEventListener("click", capture, true)
  }
}
