import type { KeyboardEvent, MouseEvent, PointerEvent, TouchEvent } from "react"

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
function guardRowSelection(event: MouseEvent<HTMLElement>) {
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

function moveRowFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.nativeEvent.isComposing
  )
    return
  const { currentTarget: row, target } = event
  if (!(target instanceof HTMLElement) || target.closest("[data-row-navigation]") !== row) return
  if (
    !target.matches("a[href], button") ||
    target.closest("[contenteditable], [data-row-ignore], [role=menu], [role=dialog]")
  )
    return
  if (target.matches('[aria-expanded="true"], [aria-haspopup="menu"]:not([data-row-action])')) return

  // A closed primary menu trigger is also the only tab stop in an admin row.
  event.preventDefault()
  event.stopPropagation()
  const direction = event.key === "ArrowDown" ? "nextElementSibling" : "previousElementSibling"
  for (let next = row[direction]; next; next = next[direction]) {
    if (!(next instanceof HTMLElement) || !next.hasAttribute("data-row-navigation")) continue
    const action = next.matches("a[href]") ? next : next.querySelector<HTMLElement>("[data-row-action]")
    if (
      !action ||
      action.tabIndex < 0 ||
      action.closest('[hidden], [inert], :disabled, [aria-disabled="true"], [data-disabled]')
    )
      continue
    action.focus({ preventScroll: true })
    if (action.ownerDocument.activeElement !== action) continue
    const visible = next.offsetHeight > window.innerHeight ? action : next
    visible.scrollIntoView({ block: "nearest", inline: "nearest" })
    break
  }
}

const longPressMs = 500
type Gesture = {
  id: number
  x: number
  y: number
  time: number
  release?: () => void
  moved: boolean
}
const touches = new WeakMap<HTMLElement, Gesture>()

function clearTouch(row: HTMLElement) {
  const start = touches.get(row)
  if (start) {
    start.release?.()
    touches.delete(row)
  }
  return start
}

function dragged(start: Gesture, touch: { clientX: number; clientY: number }) {
  return Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 10
}

function pressRow(row: HTMLElement, target: Element) {
  const action = target.closest<HTMLElement>("button, a")
  const pressed = action && row.contains(action) && !action.hasAttribute("data-row-action") ? action : row
  if (!pressed.matches(":disabled, [aria-disabled=true]")) pressed.dataset.rowPressed = ""
  // A native long press can take over without delivering touchend to the row.
  const timer = setTimeout(() => {
    delete pressed.dataset.rowPressed
  }, longPressMs)
  return () => {
    clearTimeout(timer)
    delete pressed.dataset.rowPressed
  }
}

function startTouch(event: TouchEvent<HTMLElement>, feedback?: typeof pressRow) {
  const { currentTarget, target, touches: contacts } = event
  clearTouch(currentTarget)
  if (contacts.length !== 1 || !(target instanceof Element)) return
  if (feedback && !currentTarget.contains(target)) return
  const { identifier, clientX, clientY } = contacts[0]!
  touches.set(currentTarget, {
    id: identifier,
    x: clientX,
    y: clientY,
    time: event.timeStamp,
    moved: false,
    release: feedback?.(currentTarget, target),
  })
}

export const pageTouch = {
  onTouchStartCapture(event: TouchEvent<HTMLElement>) {
    startTouch(event)
  },
  onTouchMoveCapture(event: TouchEvent<HTMLElement>) {
    const start = touches.get(event.currentTarget)
    const touch = event.changedTouches[0]
    if (start && !start.moved && touch?.identifier === start.id && dragged(start, touch)) {
      start.moved = true
      start.release?.()
    }
  },
  onTouchCancelCapture(event: TouchEvent<HTMLElement>) {
    clearTouch(event.currentTarget)
  },
  onTouchEndCapture(event: TouchEvent<HTMLElement>) {
    const start = clearTouch(event.currentTarget)
    const end = event.changedTouches[0]
    if (!start || !end || end.identifier !== start.id || !event.cancelable) return
    // A fast swipe can generate a click on a different control at the release point.
    if (start.moved || dragged(start, end) || (start.release && event.timeStamp - start.time >= longPressMs))
      event.preventDefault()
  },
}

export const rowTouch = {
  ...pageTouch,
  onTouchStartCapture(event: TouchEvent<HTMLElement>) {
    startTouch(event, pressRow)
  },
}

export const selectableRow = {
  "data-row-navigation": "",
  onKeyDownCapture: moveRowFocus,
  onClickCapture: guardRowSelection,
  ...rowTouch,
}

export const clickableRow = {
  "data-clickable-row": "",
  onPointerDownCapture: enableMenu,
  ...selectableRow,
  onClick: activateRow,
  onAuxClick: activateRow,
}
