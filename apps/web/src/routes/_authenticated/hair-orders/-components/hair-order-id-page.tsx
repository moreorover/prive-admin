import { IconArrowLeft, IconCalculator, IconPencil, IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"
import { useState, type ComponentProps } from "react"

import type { HairAssignedRow } from "@/components/hair-assigned/row"

import { formatMinor } from "@/lib/currency"

import type { useHairOrderDetailData } from "../-data/hair-order-detail-data"
import type { Person } from "../../../-data/desk"

import { HairForm } from "../../-components/hair-sale-form"
import { HairSaleRow } from "../../-components/hair-sale-row"
import { AppointmentNotesCard } from "../../appointments/-components/appointment-notes-card"
import { Editor, ConfirmDelete } from "../../customers/-components/customer-controls"
import { CustomerChoice, OrderForm, type Customers, type OrderValues } from "./order-form"

export type OrderPanel = { kind: "edit" | "assign" } | { kind: "editSale" | "deleteSale"; row: HairAssignedRow }
type Props = {
  detailData: ReturnType<typeof useHairOrderDetailData>
  customers: Customers
  panel: OrderPanel | null
  onPanel: (next: OrderPanel | null) => void
  pending: boolean
  error?: string
  recalculatePending: boolean
  onRecalculate: () => void
  onUpdateOrder: (v: OrderValues) => void
  onCreate: (v: { clientId: string; appointmentId: null; hairOrderId: string }) => void
  onUpdate: ComponentProps<typeof HairForm>["onUpdateHairAssigned"]
  onDelete: (id: string) => void
}
export function HairOrderDetailPage(props: Props) {
  const {
    detailData: { hairOrder: o },
    panel,
    onPanel,
    onUpdateOrder,
    pending,
    error,
    onRecalculate,
    recalculatePending,
    onDelete,
  } = props
  const close = () => onPanel(null)
  if (!o) return <h1>Hair order unavailable</h1>
  const metrics = [
    ["Received", o.weightReceived + " g"],
    ["Used", o.weightUsed + " g"],
    ["Remaining", o.weightReceived - o.weightUsed + " g"],
    ["Cost per gram", formatMinor(o.pricePerGram, "EUR")],
    ["Total", formatMinor(o.total, "EUR")],
  ]
  const cost = o.weightReceived ? Math.round(o.total / o.weightReceived) : 0
  const stale =
    o.pricePerGram !== cost || o.hairAssigned.some((item) => item.profit !== item.soldFor - item.weightInGrams * cost)
  return (
    <div className="orders">
      <Link className="backCustomers" to="/hair-orders">
        <IconArrowLeft size={15} />
        Hair orders
      </Link>
      <div className="title">
        <div>
          <div className="orderTitle">
            <h1>Hair order #{o.uid}</h1>
            <span className="orderState" data-complete={o.status === "COMPLETED"}>
              {o.status === "COMPLETED" ? "Completed" : "Pending"}
            </span>
          </div>
          <div className="contact">
            <Link to="/customers/$customerId/appointments" params={{ customerId: o.customer.id }}>
              {o.customer.name}
            </Link>
            <span>Placed {o.placedAt ? dayjs(o.placedAt).format("D MMM YYYY") : "—"}</span>
            <span>Arrived {o.arrivedAt ? dayjs(o.arrivedAt).format("D MMM YYYY") : "—"}</span>
            <span>Created by {o.createdBy?.name ?? "Unknown"}</span>
          </div>
        </div>
        <div className="profileActions">
          <Button disabled={recalculatePending} onClick={onRecalculate}>
            <IconCalculator size={15} />
            {recalculatePending ? "Recalculating…" : "Recalculate"}
          </Button>
          <Button disabled={recalculatePending} onClick={() => onPanel({ kind: "edit" })}>
            <IconPencil size={15} />
            Edit order
          </Button>
        </div>
      </div>
      <dl className="metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {stale && <p role="status">Recalculate to update the cost per gram and profit on existing sales.</p>}
      <div className="orderBody">
        <article className="records">
          <div className="detailLine">
            <h2>Hair assigned</h2>
            <Button className="primary" disabled={recalculatePending} onClick={() => onPanel({ kind: "assign" })}>
              <IconPlus size={15} />
              Assign hair
            </Button>
          </div>
          {o.hairAssigned.map((row) => (
            <HairSaleRow
              key={row.id}
              row={row}
              disabled={recalculatePending}
              onHairEditItemChange={(item) => onPanel({ kind: "editSale", row: item })}
              onHairDeleteItemChange={(item) => onPanel({ kind: "deleteSale", row: item })}
            />
          ))}
          {!o.hairAssigned.length && <div className="detailLine">No hair assigned yet.</div>}
        </article>
        <AppointmentNotesCard notes={o.notes} />
      </div>
      {panel?.kind === "edit" && (
        <OrderForm order={o} save={onUpdateOrder} close={close} pending={pending} error={error} />
      )}
      {panel?.kind === "deleteSale" && (
        <ConfirmDelete
          title="Delete assignment"
          description={
            [panel.row.client?.name, panel.row.weightInGrams + " g", formatMinor(panel.row.soldFor, "EUR")].join(
              " · ",
            ) + ". This cannot be undone."
          }
          close={close}
          pending={pending}
          error={error}
          remove={() => onDelete(panel.row.id)}
        />
      )}
      {(panel?.kind === "assign" || panel?.kind === "editSale") && (
        <Assignment {...props} client={o.customer} orderId={o.id} />
      )}
    </div>
  )
}
function Assignment({
  client,
  orderId,
  customers,
  panel,
  onPanel,
  pending,
  error,
  detailData,
  onCreate,
  onUpdate,
}: Props & { client: Person; orderId: string }) {
  const [selectedCustomer, setCustomer] = useState<Person>()
  const customer = selectedCustomer ?? client
  const row = panel?.kind === "editSale" ? panel.row : null
  const close = () => onPanel(null)
  return (
    <Editor
      title={row ? "Edit assignment" : "Assign hair"}
      description={
        row
          ? (row.client?.name ?? client.name)
          : "Choose the client and source order. Enter weight and sale price after assigning."
      }
      close={close}
      pending={pending}
      error={error ?? customers.error}
    >
      {!row && (
        <div className="assignmentClient">
          <CustomerChoice customers={customers} customer={customer} change={setCustomer} />
        </div>
      )}
      <HairForm
        row={row}
        detailData={detailData}
        initialOrderId={orderId}
        individual={!!row && !row.appointmentId}
        pending={pending}
        close={close}
        onCreate={(hairOrderId) => onCreate({ clientId: customer.id, hairOrderId, appointmentId: null })}
        onUpdateHairAssigned={onUpdate}
      />
    </Editor>
  )
}
