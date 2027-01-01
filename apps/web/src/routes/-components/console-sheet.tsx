import type { ReactNode } from "react"

import { Dialog } from "@ui-sdk/react/dialog"

import { DialogFrame } from "@/routes/-components/dialog-frame"

export function Sheet({
  title,
  opened,
  onClose,
  children,
  pending,
}: {
  title: ReactNode
  opened: boolean
  onClose: () => void
  children: ReactNode
  pending?: boolean
}) {
  return opened ? (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !pending) onClose()
      }}
    >
      <DialogFrame title={title} pending={pending}>
        {children}
      </DialogFrame>
    </Dialog>
  ) : null
}
