import { Button } from "@ui-sdk/react/button"

import { dismissOfflineNotice, useNotificationState } from "./notification-store"

export function NotificationRegion() {
  const { region: Region, offline } = useNotificationState()
  const [first] = offline
  if (first) {
    // Network failures can also prevent the notification chunk from loading.
    return (
      <div className="noticeLayer" role="alert">
        <div data-slot="toast-list">
          <div data-slot="toast" data-type={first.color === "red" ? "error" : "info"}>
            {first.message || "Something went wrong"}
            <Button data-slot="toast-close" onClick={dismissOfflineNotice}>
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    )
  }
  return Region ? <Region /> : null
}
