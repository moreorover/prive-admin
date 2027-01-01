import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import type { Customer, DetailProps } from "./appointment-detail-page"
export function CustomerLink({ customer }: { customer: Customer }) {
  return (
    <Link to="/customers/$customerId/appointments" params={{ customerId: customer.id }}>
      {customer.name}
    </Link>
  )
}
export function AppointmentPeopleSection({
  appointment: a,
  onPanel,
}: {
  appointment: NonNullable<DetailProps["detailData"]["appointment"]>
  onPanel: DetailProps["onPanel"]
}) {
  return (
    <>
      <div>
        <dt>Master</dt>
        <dd>
          <CustomerLink customer={a.master} />
        </dd>
        <dd>
          <Button aria-label="Change master" onClick={() => onPanel({ kind: "master" })}>
            Change
          </Button>
        </dd>
      </div>
      <div>
        <dt>Personnel</dt>
        <dd className="visitPersonnel">
          {a.personnel.length ? (
            a.personnel.map((p) => (
              <CustomerLink key={p.personnelId} customer={{ id: p.personnelId, name: p.personnel.name }} />
            ))
          ) : (
            <span>Unassigned</span>
          )}
        </dd>
        <dd>
          <Button aria-label="Manage personnel" onClick={() => onPanel({ kind: "people" })}>
            Manage
          </Button>
        </dd>
      </div>
    </>
  )
}
