import type { ReactNode } from "react"

import { IconX } from "@tabler/icons-react"
import { Dialog, DialogContent, DialogTitle, DialogClose } from "@ui-sdk/react/dialog"
type Heading = { title?: ReactNode; description?: ReactNode; actions?: ReactNode }
export function HeadingBar({ title, description, actions }: Heading) {
  return (
    <div className="title">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions}
    </div>
  )
}
export function Panel({ title, description, actions, children }: Heading & { children: ReactNode }) {
  return (
    <div className="opPanel">
      {(title || actions || description) && (
        <div className="opBetween">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </div>
  )
}
export function Toolbar({ count, countLabel, children }: { count: number; countLabel: string; children: ReactNode }) {
  return (
    <div className="opToolbar">
      <div className="opTools">{children}</div>
      <span role="status">
        {count} {countLabel}
      </span>
    </div>
  )
}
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
