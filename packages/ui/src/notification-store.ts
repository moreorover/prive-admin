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

export function useNotificationState() {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

export function dismissOfflineNotice() {
  update({ ...state, offline: state.offline.slice(1) })
}
