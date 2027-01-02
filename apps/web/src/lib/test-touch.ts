export function touch(
  target: Element,
  type: "touchstart" | "touchend" | "touchmove" | "touchcancel",
  y: number,
  timeStamp = 0,
  cancelable = true,
) {
  const event = new Event(type, { bubbles: true, cancelable })
  const contact = { identifier: 1, clientX: 77, clientY: y }
  Object.defineProperties(event, {
    timeStamp: { value: timeStamp },
    touches: { value: type === "touchstart" || type === "touchmove" ? [contact] : [] },
    changedTouches: { value: [contact] },
  })
  return target.dispatchEvent(event)
}
