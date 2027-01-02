import { IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"

import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"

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
        <h2>
          Workspace salons <span>{salons.length}</span>
        </h2>
        <Link className="entityAction" to="/salons/new" search={{ entityId }}>
          <IconPlus size={15} />
          New salon
        </Link>
      </div>
      <div className="entitySalons">
        {salons.length ? (
          salons.map((s) => (
            <div key={s.id} {...clickableRow} data-return-row={s.id} className="salonRow">
              <div className="salonName">
                <strong>{s.name}</strong>
                <small>{s.address || "—"}</small>
              </div>
              <Link
                data-row-action=""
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
          <EmptyState>No salons.</EmptyState>
        )}
      </div>
    </>
  )
}
