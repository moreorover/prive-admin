import { IconPencil, IconTrash } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"

import type { HairAssignedRow } from "@/components/hair-assigned/row"

import { clickableRow } from "@/lib/clickable-row"
import { formatMinor } from "@/lib/currency"

import { SaleAmountLink } from "./sale-amount-link"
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
    <div {...clickableRow} data-return-row={row.id} className="detailLine hairLine">
      <div className="entry">
        {row.hairOrder && (
          <Link to="/hair-orders/$hairOrderId" params={{ hairOrderId: row.hairOrder.id }}>
            Order #{row.hairOrder.uid}
          </Link>
        )}
        {row.client && (
          <Link to="/customers/$customerId/appointments" params={{ customerId: row.client.id }}>
            {row.client.name}
          </Link>
        )}
        <small>
          {row.appointmentId ? (
            <Link to="/appointments/$appointmentId" params={{ appointmentId: row.appointmentId }}>
              Appointment
            </Link>
          ) : (
            "Individual"
          )}
          {row.soldAt && " · " + dayjs(row.soldAt).format("D MMM YYYY")}
        </small>
        {(!row.weightInGrams || !row.soldFor) && <small className="outflow">Missing weight or sale price</small>}
      </div>
      <div className="hairValues">
        {(
          [
            ["Weight", row.weightInGrams + " g"],
            ["Sold for", <SaleAmountLink sale={row} />],
            ["Profit", formatMinor(row.profit, "EUR")],
            ["Per gram", formatMinor(row.pricePerGram, "EUR")],
          ] as const
        ).map(([label, value]) => (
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
