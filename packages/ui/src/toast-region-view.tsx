import { Toast, ToastRegion, ToastClose, ToastTitle } from "@ui-sdk/react/toast"

import { toaster } from "./toast-store"

export function ToastRegionView() {
  return (
    <ToastRegion className="noticeLayer" toaster={toaster} aria-label="Notifications" expanded maxVisible={3}>
      {() => (
        <Toast>
          <ToastTitle />
          <ToastClose aria-label="Dismiss notification">Dismiss</ToastClose>
        </Toast>
      )}
    </ToastRegion>
  )
}
