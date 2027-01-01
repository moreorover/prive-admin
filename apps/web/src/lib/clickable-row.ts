import type { MouseEvent } from "react"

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
  const selection = row.ownerDocument.getSelection()
  if (selection && !selection.isCollapsed && (row.contains(selection.anchorNode) || row.contains(selection.focusNode)))
    return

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

export const clickableRow = {
  "data-clickable-row": "",
  onClick: activateRow,
  onAuxClick: activateRow,
}
