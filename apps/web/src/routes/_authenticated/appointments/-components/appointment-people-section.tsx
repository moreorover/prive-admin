import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { clickableRow } from "@/lib/clickable-row"

import type { Customer, DetailProps } from "./appointment-detail-page"
export function CustomerLink({
  customer,
  appointmentId,
  primary,
}: {
  customer: Customer
  appointmentId: string
  primary?: boolean
}) {
  return (
    <Link
      data-row-action={primary ? "" : undefined}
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
      <div {...clickableRow} data-return-row="master">
        <dt>Master</dt>
        <dd>
          <CustomerLink primary appointmentId={a.id} customer={a.master} />
        </dd>
        <dd>
          <Button aria-label="Change master" onClick={() => onPanel({ kind: "master" })}>
            Change
          </Button>
        </dd>
      </div>
      <div {...clickableRow} data-return-row="personnel">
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
          <Button data-row-action="" aria-label="Manage personnel" onClick={() => onPanel({ kind: "people" })}>
            Manage
          </Button>
        </dd>
      </div>
    </>
  )
}
