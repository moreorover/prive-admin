import { Toast, ToastRegion, ToastClose, ToastTitle, createToaster } from "@ui-sdk/react/toast"

const toaster = createToaster()
const types = { green: "success", red: "error", yellow: "warning" } as const
export const notifications = {
  show({ message, color }: { message?: string; color: keyof typeof types }) {
    toaster(message || "Something went wrong", { type: types[color], duration: color === "green" ? 3500 : 6500 })
  },
}

export function NotificationRegion() {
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
