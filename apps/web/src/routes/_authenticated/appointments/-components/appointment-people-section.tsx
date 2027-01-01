import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import type { Customer, DetailProps } from "./appointment-detail-page"
export function CustomerLink({ customer, appointmentId }: { customer: Customer; appointmentId: string }) {
  return (
    <Link
      to="/customers/$customerId/appointments"
      params={{ customerId: customer.id }}
      search={{ fromAppointment: appointmentId }}
    >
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
      <div data-return-row="master">
        <dt>Master</dt>
        <dd>
          <CustomerLink appointmentId={a.id} customer={a.master} />
        </dd>
        <dd>
          <Button aria-label="Change master" onClick={() => onPanel({ kind: "master" })}>
            Change
          </Button>
        </dd>
      </div>
      <div data-return-row="personnel">
        <dt>Personnel</dt>
        <dd className="visitPersonnel">
          {a.personnel.length ? (
            a.personnel.map((p) => (
              <CustomerLink
                appointmentId={a.id}
                key={p.personnelId}
                customer={{ id: p.personnelId, name: p.personnel.name }}
              />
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
