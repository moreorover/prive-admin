import { IconCash } from "@tabler/icons-react"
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
  function person(customer: Customer) {
    return (
      <div key={customer.id} className="visitPerson">
        <CustomerLink customer={customer} />
        <Button
          aria-label={"New transaction for " + customer.name}
          title="New transaction"
          onClick={() => onPanel({ kind: "newTx", customer })}
        >
          <IconCash size={17} />
        </Button>
      </div>
    )
  }
  return (
    <>
      <div>
        <dt>Master</dt>
        <dd>{person(a.master)}</dd>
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
            a.personnel.map((p) => person({ id: p.personnelId, name: p.personnel.name }))
          ) : (
            <span>Unassigned</span>
          )}
        </dd>
        <dd>
          <Button aria-label="Pick personnel" onClick={() => onPanel({ kind: "people" })}>
            Pick
          </Button>
        </dd>
      </div>
    </>
  )
}
