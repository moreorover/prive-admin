import { IconPencil, IconTrash } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"

import type { HairAssignedRow } from "@/components/hair-assigned/row"

import { formatMinor } from "@/lib/currency"
export function HairSaleRow({
  row,
  onHairEditItemChange,
  onHairDeleteItemChange,
  disabled = false,
}: {
  row: HairAssignedRow
  onHairEditItemChange: (item: HairAssignedRow) => void
  onHairDeleteItemChange: (item: HairAssignedRow) => void
  disabled?: boolean
}) {
  return (
    <div className="detailLine hairLine">
      <div className="entry">
        {row.hairOrder && <a href={"/hair-orders/" + row.hairOrder.id}>Order #{row.hairOrder.uid}</a>}
        {row.client && <a href={"/customers/" + row.client.id}>{row.client.name}</a>}
        <small>
          {row.appointmentId ? <a href={"/appointments/" + row.appointmentId}>Appointment</a> : "Individual"}
          {row.soldAt && " · " + dayjs(row.soldAt).format("D MMM YYYY")}
        </small>
        {(!row.weightInGrams || !row.soldFor) && <small className="outflow">Missing weight or sale price</small>}
      </div>
      <div className="hairValues">
        {[
          ["Weight", row.weightInGrams + " g"],
          ["Sold for", formatMinor(row.soldFor, "EUR")],
          ["Profit", formatMinor(row.profit, "EUR")],
          ["Per gram", formatMinor(row.pricePerGram, "EUR")],
        ].map(([label, value]) => (
          <div key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="rowActions">
        <Button
          disabled={disabled}
          aria-label={"Edit sale " + (row.hairOrder?.uid ?? row.client?.name ?? row.id)}
          onClick={() => onHairEditItemChange(row)}
        >
          <IconPencil size={15} />
        </Button>
        <Button
          disabled={disabled}
          aria-label={"Delete sale " + (row.hairOrder?.uid ?? row.client?.name ?? row.id)}
          onClick={() => onHairDeleteItemChange(row)}
        >
          <IconTrash size={15} />
        </Button>
      </div>
    </div>
  )
}
