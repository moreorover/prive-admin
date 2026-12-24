import { IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"

export function SalonsTab({
  salons,
  entityId,
}: {
  entityId: string
  salons: { id: string; name: string; address: string | null }[]
}) {
  return (
    <>
      <div className="entityBar">
        <h2>All salons</h2>
        <Link className="entityAction" to="/salons/new" search={{ entityId }}>
          <IconPlus size={15} />
          New salon
        </Link>
      </div>
      <div className="records">
        {salons.length ? (
          salons.map((s) => (
            <div key={s.id} className="salonRow">
              <div>
                <strong>{s.name}</strong>
                <small>{s.address || "—"}</small>
              </div>
              <Link
                to="/salons/$salonId"
                params={{ salonId: s.id }}
                search={{ entityId }}
                aria-label={"Edit " + s.name}
              >
                Edit
              </Link>
            </div>
          ))
        ) : (
          <p>No salons.</p>
        )}
      </div>
    </>
  )
}
