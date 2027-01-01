import type { ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogClose,
} from "@ui-sdk/react/alert-dialog"
import { Dialog } from "@ui-sdk/react/dialog"

import { DialogFrame } from "@/routes/-components/dialog-frame"
import { FormError } from "@/routes/-components/form-error"

type Popup = {
  title: string
  description: string
  pending: boolean
  error?: string
  closeLabel?: string
  close: () => void
}
export function Editor({
  title,
  description,
  pending,
  error,
  close,
  closeLabel,
  children,
}: Popup & { children: ReactNode }) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close()
      }}
    >
      <DialogFrame closeLabel={closeLabel} title={title} description={description} pending={pending}>
        <FormError message={error} />
        {children}
      </DialogFrame>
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
        <FormError message={error} />
        <footer>
          <AlertDialogClose disabled={pending}>Cancel</AlertDialogClose>
          <AlertDialogClose
            value="confirm"
            data-agent-confirm={title}
            className="danger"
            aria-busy={pending}
            disabled={pending}
          >
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogClose>
        </footer>
      </AlertDialogContent>
    </AlertDialog>
  )
}
