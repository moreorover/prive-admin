import { IconCash, IconUsers } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"

import type { Customer, DetailProps } from "./appointment-detail-page"
export function CustomerLink({ customer }: { customer: Customer }) {
  return <a href={"/customers/" + customer.id}>{customer.name}</a>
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
      <div key={customer.id} className="detailLine">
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
    <article>
      <div className="detailLine">
        <h2>Master</h2>
        <Button aria-label="Change master" onClick={() => onPanel({ kind: "master" })}>
          Change
        </Button>
      </div>
      {person(a.master)}
      <div className="detailLine">
        <h2>Personnel</h2>
        <Button aria-label="Pick personnel" onClick={() => onPanel({ kind: "people" })}>
          <IconUsers size={15} />
          Pick
        </Button>
      </div>
      {a.personnel.length ? (
        a.personnel.map((p) => person({ id: p.personnelId, name: p.personnel.name }))
      ) : (
        <div className="detailLine">No personnel assigned.</div>
      )}
    </article>
  )
}
