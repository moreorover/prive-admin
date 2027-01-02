import { IconPlus, IconTrash } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Textarea } from "@ui-sdk/react/textarea"
import dayjs from "dayjs"
import { useState } from "react"

import { EmptyState } from "@/components/page-state"
import { FormActions } from "@/routes/-components/form-actions"
import { FormField } from "@/routes/-components/form-field"

import { PAGE_SIZE } from "../-data/notes-data"
import { SearchBox, Pages } from "../../-components/customer-controls"
import { Editor, ConfirmDelete } from "../../-components/customer-dialogs"

type CustomerNote = {
  id: string
  note: string
  createdAt: Date | string
  createdBy?: { name: string | null } | null
}

export function NotesPage({
  customerId,
  page,
  open,
  onOpen,
  deleting,
  onDeleting,
  error,
  deletePending,
  searchValue,
  data,
  createPending,
  onCreateNote,
  onDeleteNote,
  onSearchChange,
  onPageChange,
}: {
  customerId: string
  page: number
  open: boolean
  onOpen: (v: boolean) => void
  deleting: string | null
  onDeleting: (id: string | null) => void
  error?: string
  deletePending: boolean
  searchValue: string
  data: { items: CustomerNote[]; totalCount: number } | undefined
  createPending: boolean
  onCreateNote: (values: { note: string; customerId: string }) => void
  onDeleteNote: (id: string) => void
  onSearchChange: (search: string) => void
  onPageChange: (page: number) => void
}) {
  const notes = data?.items ?? []
  return (
    <>
      <div className="customerTools">
        <SearchBox placeholder="Search" resource="notes" value={searchValue} change={onSearchChange} />
        <Button className="primary" onClick={() => onOpen(true)}>
          <IconPlus size={15} />
          Add note
        </Button>
      </div>
      <div className="records">
        {notes.map((n) => (
          <div key={n.id} className="detailLine">
            <div className="entry">
              <div className="note">{n.note}</div>
              <small>
                {n.createdBy?.name ?? "Unknown"} · {dayjs(n.createdAt).format("D MMM YYYY, HH:mm")}
              </small>
            </div>
            <Button aria-label={"Delete note " + n.note.slice(0, 40)} onClick={() => onDeleting(n.id)}>
              <IconTrash size={16} />
            </Button>
          </div>
        ))}
        {!notes.length && (
          <EmptyState>{searchValue.trim() ? "No notes match your search." : "No notes yet."}</EmptyState>
        )}
      </div>
      <Pages count={data?.totalCount ?? 0} page={page} size={PAGE_SIZE} change={onPageChange} />
      {open && (
        <AddNote
          pending={createPending}
          error={error}
          close={() => onOpen(false)}
          save={(note) => onCreateNote({ note, customerId })}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title="Delete note"
          description={notes.find((n) => n.id === deleting)?.note ?? "This cannot be undone."}
          pending={deletePending}
          error={error}
          close={() => onDeleting(null)}
          remove={() => onDeleteNote(deleting)}
        />
      )}
    </>
  )
}
function AddNote({
  pending,
  error,
  close,
  save,
}: {
  pending: boolean
  error?: string
  close: () => void
  save: (note: string) => void
}) {
  const [note, setNote] = useState("")
  return (
    <Editor
      title="Add note"
      description="Save an internal note on this customer’s record."
      pending={pending}
      error={error}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!pending && note.trim()) save(note.trim())
        }}
      >
        <FormField label="Note" error={note && !note.trim() ? "Note is required" : undefined}>
          <Textarea name="note" rows={5} required value={note} onValueChange={setNote} />
        </FormField>
        <FormActions pending={pending} label="Add note" onClose={close} />
      </form>
    </Editor>
  )
}
