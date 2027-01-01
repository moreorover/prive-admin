import type { ReactNode } from "react"

import { IconX } from "@tabler/icons-react"
import { DialogClose, DialogContent, DialogDescription, DialogTitle } from "@ui-sdk/react/dialog"

export function DialogFrame({
  title,
  description,
  children,
  pending,
  closeLabel = "Close dialog",
}: {
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  pending?: boolean
  closeLabel?: string
}) {
  return (
    <DialogContent>
      <div className="dialogHeading">
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </div>
      {children}
      <DialogClose aria-label={closeLabel} disabled={pending} className="dialogDismiss">
        <IconX size={17} />
      </DialogClose>
    </DialogContent>
  )
}
