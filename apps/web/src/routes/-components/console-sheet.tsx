import type { ReactNode } from "react"

import { IconX } from "@tabler/icons-react"
import { Dialog, DialogContent, DialogTitle, DialogClose } from "@ui-sdk/react/dialog"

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
      <DialogContent>
        <div className="opBetween">
          <DialogTitle>{title}</DialogTitle>
          <DialogClose aria-label="Close dialog" disabled={pending}>
            <IconX size={15} />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  ) : null
}
