import { createAgent } from "@ui-sdk/react/agent"
// @vitest-environment happy-dom
import { Button } from "@ui-sdk/react/button"
import { createPortal, flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { it, expect, vi, afterEach } from "vite-plus/test"

import { clickableRow, pageTouch, selectableRow } from "./clickable-row"

function renderRow() {
  const primary = vi.fn<() => void>()
  const secondary = vi.fn<() => void>()
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  flushSync(() =>
    root.render(
      <div tabIndex={-1}>
        <table>
          <tbody>
            <tr {...clickableRow}>
              <td>
                <a
                  data-row-action=""
                  href="/customers/one"
                  onClick={(event) => {
                    event.preventDefault()
                    primary()
                  }}
                >
                  Customer
                </a>
              </td>
              <td>
                <span>Details</span>
              </td>
              <td>
                <a
                  href="tel:123"
                  onClick={(event) => {
                    event.preventDefault()
                    secondary()
                  }}
                >
                  Phone
                </a>
                <Button onClick={secondary}>Edit</Button>
                <input aria-label="Select" type="checkbox" />
                {createPortal(<div id="portal">Other content</div>, document.body)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>,
    ),
  )
  return {
    primary,
    secondary,
    host,
    cell: host.querySelector("span")!,
    cleanup() {
      root.unmount()
      host.remove()
    },
  }
}
afterEach(() => vi.restoreAllMocks())

it("delegates plain clicks once and leaves secondary links, buttons, form controls and portals alone", async () => {
  const { primary, secondary, host, cell, cleanup } = renderRow()
  try {
    cell.click()
    expect(primary).toHaveBeenCalledTimes(1)
    host.querySelector("a")!.click()
    host.querySelectorAll("a")[1]!.click()
    const agent = createAgent()
    expect((await agent.act({ steps: [{ ref: "Edit", action: "press" }] })).ok).toBe(true)
    host.querySelector("input")!.click()
    document.getElementById("portal")!.click()
    expect(host.querySelector("input")?.checked).toBe(true)
    expect(secondary).toHaveBeenCalledTimes(2)
    expect(primary).toHaveBeenCalledTimes(2)
  } finally {
    cleanup()
  }
})
it("preserves selection, modifier clicks and the secondary mouse button", () => {
  const { cell, primary, cleanup } = renderRow()
  const open = vi.spyOn(window, "open").mockReturnValue(null)
  const selection = document.getSelection()!
  try {
    const range = document.createRange()
    range.selectNodeContents(cell)
    selection.addRange(range)
    expect(selection.isCollapsed).toBe(false)
    cell.click()
    selection.removeAllRanges()
    cell.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, button: 2 }))
    expect(open).not.toHaveBeenCalled()
    cell.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, button: 1 }))
    cell.dispatchEvent(new MouseEvent("click", { bubbles: true, metaKey: true }))
    cell.dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: true }))
    expect(open).toHaveBeenCalledTimes(3)
    expect(open).toHaveBeenCalledWith(new URL("/customers/one", document.baseURI).href, "_blank", "noopener")
    expect(primary).not.toHaveBeenCalled()
  } finally {
    selection.removeAllRanges()
    cleanup()
  }
})

it("leaves cancelled touch presses inert and activates only the tapped control", () => {
  const { cell, host, primary, secondary, cleanup } = renderRow()
  const touch = (target: Element, type: string) =>
    target.dispatchEvent(
      new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true }),
    )
  try {
    expect(touch(cell, "pointerdown")).toBe(true)
    touch(cell, "pointercancel")
    expect(primary).not.toHaveBeenCalled()

    for (const target of [host.querySelector("button")!, cell]) {
      touch(target, "pointerdown")
      touch(target, "pointerup")
      touch(target, "click")
    }
    expect(secondary).toHaveBeenCalledTimes(1)
    expect(primary).toHaveBeenCalledTimes(1)
  } finally {
    cleanup()
  }
})

it("leaves native tab gestures and context menus to each link without opening a second tab", () => {
  const { host, primary, secondary, cleanup } = renderRow()
  const open = vi.spyOn(window, "open").mockReturnValue(null)
  try {
    for (const link of host.querySelectorAll("a")) {
      for (const type of ["contextmenu", "auxclick"]) {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: type === "contextmenu" ? 2 : 1 })
        expect(link.dispatchEvent(event)).toBe(true)
      }
      for (const modifier of [{ metaKey: true }, { ctrlKey: true }]) {
        link.dispatchEvent(new MouseEvent("click", { bubbles: true, ...modifier }))
      }
    }
    expect(primary).toHaveBeenCalledTimes(2)
    expect(secondary).toHaveBeenCalledTimes(2)
    expect(open).not.toHaveBeenCalled()
  } finally {
    cleanup()
  }
})

it("suppresses pointer activation on selected links and buttons while keeping keyboard activation", () => {
  const { host, primary, secondary, cleanup } = renderRow()
  const selection = document.getSelection()!
  try {
    for (const control of host.querySelectorAll<HTMLElement>("a, button")) {
      selection.selectAllChildren(control)
      const click = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 })
      expect(control.dispatchEvent(click)).toBe(false)
    }
    expect(primary).not.toHaveBeenCalled()
    expect(secondary).not.toHaveBeenCalled()
    host.querySelector("button")!.click()
    expect(secondary).toHaveBeenCalledTimes(1)
    selection.removeAllRanges()
    host.querySelector("a")!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))
    expect(primary).toHaveBeenCalledTimes(1)
  } finally {
    selection.removeAllRanges()
    cleanup()
  }
})

it("keeps the native copy menu for selections and only stretches the row link for a background context menu", async () => {
  const { host, cell, primary, cleanup } = renderRow()
  const selection = document.getSelection()!
  const row = host.querySelector("tr")!
  const rightPress = (element: Element) =>
    element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 2 }))
  try {
    selection.selectAllChildren(cell)
    rightPress(cell)
    expect(row.hasAttribute("data-row-menu")).toBe(false)
    selection.removeAllRanges()
    rightPress(host.querySelectorAll("a")[1]!)
    rightPress(host.querySelector("button")!)
    expect(row.hasAttribute("data-row-menu")).toBe(false)
    rightPress(cell)
    expect(row.hasAttribute("data-row-menu")).toBe(true)
    expect(cell.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))).toBe(true)
    await new Promise(requestAnimationFrame)
    expect(row.hasAttribute("data-row-menu")).toBe(false)
    expect(primary).not.toHaveBeenCalled()
  } finally {
    selection.removeAllRanges()
    cleanup()
  }
})

function touch(target: Element, type: string, y: number, timeStamp: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  const contact = { identifier: 1, clientX: 77, clientY: y }
  Object.defineProperties(event, {
    timeStamp: { value: timeStamp },
    touches: { value: type === "touchstart" || type === "touchmove" ? [contact] : [] },
    changedTouches: { value: [contact] },
  })
  return target.dispatchEvent(event)
}

it("guards fast swipes from outside a row while allowing taps, long holds and native scrolling", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  const open = vi.fn<() => void>()
  flushSync(() =>
    root.render(
      <main {...pageTouch}>
        <Button>Notes</Button>
        <div {...clickableRow}>
          <Button data-row-action="" onClick={open}>
            Appointment
          </Button>
        </div>
      </main>,
    ),
  )
  try {
    const notes = host.querySelector("button")!
    expect(touch(notes, "touchstart", 625, 0)).toBe(true)
    expect(touch(notes, "touchend", 733, 10)).toBe(false)
    expect(touch(notes, "touchstart", 625, 20)).toBe(true)
    expect(touch(notes, "touchmove", 153, 40)).toBe(true)
    expect(touch(notes, "touchend", 625, 50)).toBe(false)
    expect(touch(notes, "touchstart", 625, 60)).toBe(true)
    expect(touch(notes, "touchend", 625, 900)).toBe(true)
    const button = host.querySelector("[data-row-action]")!
    expect(touch(button, "touchstart", 733, 1000)).toBe(true)
    expect(touch(button, "touchend", 731, 1100)).toBe(true)
    expect(host.querySelector("[data-row-pressed]")).toBeNull()
    expect((await createAgent().act({ steps: [{ ref: "Appointment", action: "press" }] })).ok).toBe(true)
    expect(open).toHaveBeenCalledTimes(1)
  } finally {
    root.unmount()
    host.remove()
  }
})

it("blocks a release click after a fast swipe or long press while preserving native selection and taps", () => {
  const { host, cell, primary, secondary, cleanup } = renderRow()
  vi.useFakeTimers()
  try {
    for (const target of [cell, host.querySelector("a")!, host.querySelector("button")!]) {
      const pressed = () => host.querySelector("[data-row-pressed]")
      expect(touch(target, "touchstart", 390, 0)).toBe(true)
      expect(pressed()).toBe(target.matches("button") ? target : host.querySelector("tr"))
      expect(touch(target, "touchmove", 300, 30)).toBe(true)
      expect(pressed()).toBeNull()
      expect(touch(target, "touchend", 390, 60)).toBe(false)
      touch(target, "touchstart", 390, 70)
      touch(target, "touchcancel", 390, 80)
      expect(pressed()).toBeNull()
      // Chrome can deliver a swipe without an intermediate touchmove.
      expect(touch(target, "touchstart", 390, 1)).toBe(true)
      expect(touch(target, "touchend", 206, 2)).toBe(false)
      expect(touch(target, "touchstart", 390, 10)).toBe(true)
      expect(target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))).toBe(true)
      vi.advanceTimersByTime(500)
      expect(pressed()).toBeNull()
      expect(touch(target, "touchend", 390, 850)).toBe(false)
      expect(pressed()).toBeNull()
      expect(touch(target, "touchstart", 390, 900)).toBe(true)
      expect(touch(target, "touchend", 393, 960)).toBe(true)
      expect(pressed()).toBeNull()
    }
    expect(primary).not.toHaveBeenCalled()
    expect(secondary).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
    cleanup()
  }
})

it("skips unavailable rows and leaves modified arrows, fields and other groups alone", () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  flushSync(() =>
    root.render(
      <>
        <section>
          <div {...clickableRow}>
            <a href="/one" data-row-action="">
              One
            </a>
            <input aria-label="Filter" />
          </div>
          <div {...clickableRow} hidden>
            <a href="/hidden" data-row-action="">
              Hidden
            </a>
          </div>
          <div {...clickableRow}>
            <Button disabled data-row-action="">
              Unavailable
            </Button>
          </div>
          <div>Summary</div>
          <a {...selectableRow} href="/two">
            Two
          </a>
        </section>
        <section>
          <a {...selectableRow} href="/three">
            Three
          </a>
        </section>
      </>,
    ),
  )
  const arrow = (key: string, init: KeyboardEventInit = {}) =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
    )
  try {
    const first = host.querySelector("a")!
    const second = host.querySelector<HTMLAnchorElement>('[href="/two"]')!
    const input = host.querySelector("input")!
    input.focus()
    expect(arrow("ArrowDown")).toBe(true)
    expect(document.activeElement).toBe(input)
    first.focus()
    for (const modifier of ["shiftKey", "altKey", "ctrlKey", "metaKey"])
      expect(arrow("ArrowDown", { [modifier]: true })).toBe(true)
    expect(arrow("ArrowRight")).toBe(true)
    expect(document.activeElement).toBe(first)
    arrow("ArrowDown")
    expect(document.activeElement).toBe(second)
    arrow("ArrowDown")
    expect(document.activeElement).toBe(second)
    arrow("ArrowUp")
    expect(document.activeElement).toBe(first)
  } finally {
    root.unmount()
    host.remove()
  }
})
