import type { ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogClose,
} from "@ui-sdk/react/alert-dialog"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@ui-sdk/react/dialog"

type Popup = { title: string; description: string; pending: boolean; error?: string; close: () => void }
export function Editor({ title, description, pending, error, close, children }: Popup & { children: ReactNode }) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close()
      }}
    >
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {error && <p role="alert">{error}</p>}
        {children}
      </DialogContent>
    </Dialog>
  )
}
export function ConfirmDelete({ title, description, pending, error, close, remove }: Popup & { remove: () => void }) {
  return (
    <AlertDialog
      open
      onOpenChange={(open, details) => {
        if (open || pending) return
        if (details.returnValue === "confirm") {
          details.cancel()
          remove()
        } else close()
      }}
    >
      <AlertDialogContent>
        <AlertDialogTitle>{title}?</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        {error && <p role="alert">{error}</p>}
        <footer>
          <AlertDialogClose disabled={pending}>Cancel</AlertDialogClose>
          <AlertDialogClose value="confirm" data-agent-confirm={title} className="danger" disabled={pending}>
            Delete
          </AlertDialogClose>
        </footer>
      </AlertDialogContent>
    </AlertDialog>
  )
}
