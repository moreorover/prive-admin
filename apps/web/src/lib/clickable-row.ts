import type { MouseEvent, PointerEvent } from "react"

const interactive = [
  "a",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  "summary",
  "audio",
  "video",
  "[contenteditable]",
  "[tabindex]",
  "[role=button]",
  "[role=link]",
  "[role=menuitem]",
  "[aria-disabled=true]",
  "[data-row-ignore]",
].join(",")

// Keep a single native focus target. Only delegate pointer clicks on the rest of the row.
function activateRow(event: MouseEvent<HTMLElement>) {
  const { currentTarget: row, target } = event
  if (event.defaultPrevented || event.button > 1 || event.altKey || !(target instanceof Element)) return
  if (target.closest("[data-clickable-row]") !== row || row.contains(target.closest(interactive))) return
  if (hasSelection(row)) return

  const action = row.querySelector<HTMLElement>("[data-row-action]")
  if (!action || action.matches(":disabled, [aria-disabled=true], [data-disabled]")) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1) {
    if (action instanceof HTMLAnchorElement) {
      event.preventDefault()
      window.open(action.href, "_blank", "noopener")
    }
    return
  }
  if (action instanceof HTMLButtonElement) action.focus({ preventScroll: true })
  action.click()
}

function hasSelection(element: Element) {
  const selection = element.ownerDocument.getSelection()
  return (
    selection &&
    !selection.isCollapsed &&
    (element.contains(selection.anchorNode) || element.contains(selection.focusNode))
  )
}

// A drag ending inside a link can still dispatch a click before the router runs.
export function guardRowSelection(event: MouseEvent<HTMLElement>) {
  if (!event.detail || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
  const { currentTarget: row, target } = event
  if (!(target instanceof Element) || !row.contains(target)) return
  const control = target.closest("a, button")
  if (!control || !row.contains(control) || !hasSelection(control)) return
  event.preventDefault()
  event.stopPropagation()
}

// Only stretch the link for a native context menu. A permanent overlay intercepts text selection.
function enableMenu(event: PointerEvent<HTMLElement>) {
  if (event.button !== 2 && !event.ctrlKey) return
  const { currentTarget: row, target } = event
  if (!(target instanceof Element) || !row.contains(target) || row.contains(target.closest(interactive))) return
  if (hasSelection(row) || !row.querySelector("a[data-row-action][href]")) return

  const controller = new AbortController()
  row.dataset.rowMenu = ""
  const clear = () => {
    controller.abort()
    // Some browsers dispatch contextmenu just after pointerup.
    requestAnimationFrame(() => delete row.dataset.rowMenu)
  }
  for (const type of ["contextmenu", "pointerup", "pointercancel", "blur"]) {
    window.addEventListener(type, clear, { capture: true, signal: controller.signal })
  }
}

export const clickableRow = {
  "data-clickable-row": "",
  onPointerDownCapture: enableMenu,
  onClickCapture: guardRowSelection,
  onClick: activateRow,
  onAuxClick: activateRow,
}
