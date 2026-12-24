import { Button } from "@ui-sdk/react/button"
import { useSyncExternalStore } from "react"

type ToastModule = typeof import("./toast-region")
type Notice = Parameters<ToastModule["showToast"]>[0]
type State = { region: ToastModule["ToastRegionView"] | null; offline: Notice[] }

let state: State = { region: null, offline: [] }
const snapshot = () => state
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function update(next: State) {
  state = next
  listeners.forEach((notify) => notify())
}

export const notifications = {
  show(notice: Notice) {
    void import("./toast-region").then(
      ({ ToastRegionView, showToast }) => {
        if (!state.region) update({ ...state, region: ToastRegionView })
        showToast(notice)
      },
      () => update({ ...state, offline: [...state.offline, notice] }),
    )
  },
}

export function NotificationRegion() {
  const { region: Region, offline } = useSyncExternalStore(subscribe, snapshot, snapshot)
  const [first] = offline
  if (first) {
    // Network failures can also prevent the notification chunk from loading.
    return (
      <div className="noticeLayer" role="alert">
        <div data-slot="toast-list">
          <div data-slot="toast" data-type={first.color === "red" ? "error" : "info"}>
            {first.message || "Something went wrong"}
            <Button data-slot="toast-close" onClick={() => update({ ...state, offline: state.offline.slice(1) })}>
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    )
  }
  return Region ? <Region /> : null
}
