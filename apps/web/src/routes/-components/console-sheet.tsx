import type { ReactNode } from "react"

import { Dialog } from "@ui-sdk/react/dialog"

import { DialogFrame } from "@/routes/-components/dialog-frame"
import { FormError } from "@/routes/-components/form-error"

export function Sheet({
  title,
  opened,
  onClose,
  children,
  pending,
  error,
}: {
  title: ReactNode
  opened: boolean
  onClose: () => void
  children: ReactNode
  pending?: boolean
  error?: string
}) {
  return opened ? (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !pending) onClose()
      }}
    >
      <DialogFrame title={title} pending={pending}>
        <FormError message={error} />
        {children}
      </DialogFrame>
    </Dialog>
  ) : null
}
