import type { ReactNode } from "react"

import { IconChevronLeft, IconChevronRight, IconSearch } from "@tabler/icons-react"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogClose,
} from "@ui-sdk/react/alert-dialog"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@ui-sdk/react/dialog"
import { Input } from "@ui-sdk/react/input"
import {
  Pagination,
  PaginationList,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
  PaginationLink,
} from "@ui-sdk/react/pagination"

export function SearchBox({
  resource,
  value,
  change,
}: {
  resource: string
  value: string
  change: (v: string) => void
}) {
  const label = "Search " + resource
  return (
    <div className="customerSearch">
      <IconSearch size={16} />
      <Input name="search" type="search" aria-label={label} placeholder={label} value={value} onValueChange={change} />
    </div>
  )
}
export function Pages({
  page,
  count,
  size,
  change,
}: {
  page: number
  count: number
  size: number
  change: (n: number) => void
}) {
  const pages = Math.max(1, Math.ceil(count / size))
  return (
    <footer className="directoryPages">
      <span>{count ? (page - 1) * size + 1 + "–" + Math.min(page * size, count) + " of " + count : "0 results"}</span>
      {pages > 1 && (
        <Pagination aria-label="Results pages" page={page} pageCount={pages} onPageChange={(next) => change(next)}>
          <PaginationList>
            {({ items }) => (
              <>
                <PaginationItem>
                  <PaginationPrevious aria-label="Previous page">
                    <IconChevronLeft size={16} />
                  </PaginationPrevious>
                </PaginationItem>
                {items.map((item) => (
                  <PaginationItem key={item}>
                    {typeof item === "number" ? (
                      <PaginationLink page={item} />
                    ) : (
                      <PaginationEllipsis>…</PaginationEllipsis>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext aria-label="Next page">
                    <IconChevronRight size={16} />
                  </PaginationNext>
                </PaginationItem>
              </>
            )}
          </PaginationList>
        </Pagination>
      )}
    </footer>
  )
}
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
