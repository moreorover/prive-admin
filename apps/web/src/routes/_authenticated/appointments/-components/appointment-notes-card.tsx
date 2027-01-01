import dayjs from "dayjs"

import { EmptyState } from "@/components/page-state"
type Note = { id: string; note: string; createdAt: string | Date; createdBy?: { name: string } | null }
export function AppointmentNotesCard({ notes }: { notes: Note[] }) {
  return (
    <article>
      <div className="detailLine">
        <h2>Notes</h2>
      </div>
      {notes.length ? (
        notes.map((n) => (
          <div key={n.id} className="detailLine">
            <div>
              <div className="note">{n.note}</div>
              <small>
                {n.createdBy?.name ?? "Unknown"} · {dayjs(n.createdAt).format("D MMM YYYY, HH:mm")}
              </small>
            </div>
          </div>
        ))
      ) : (
        <EmptyState compact>No notes.</EmptyState>
      )}
    </article>
  )
}
