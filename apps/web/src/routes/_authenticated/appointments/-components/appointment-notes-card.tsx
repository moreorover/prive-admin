import dayjs from "dayjs"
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
        <div className="detailLine">No notes.</div>
      )}
    </article>
  )
}
