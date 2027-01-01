import { IconCalculator, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Tabs, TabsList, TabsTab, TabsPanel } from "@ui-sdk/react/tabs"
import dayjs from "dayjs"
import { useState, type ComponentProps } from "react"

import type { HairAssignedRow } from "@/components/hair-assigned/row"

import { EmptyState, LoadError } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { formatMinor } from "@/lib/currency"
import { BackLink } from "@/routes/-components/back-link"

import type { useHairOrderDetailData } from "../-data/hair-order-detail-data"
import type { Person } from "../../../-data/desk"

import { HairForm } from "../../-components/hair-sale-form"
import { SaleAmountLink } from "../../-components/sale-amount-link"
import { Editor, ConfirmDelete } from "../../customers/-components/customer-dialogs"
import { CustomerChoice, OrderForm, type Customers, type OrderValues } from "./order-form"
import { OrderStock, OrderState } from "./order-stock"
import "./order-detail.css"

export type OrderPanel = { kind: "edit" | "assign" } | { kind: "editSale" | "deleteSale"; row: HairAssignedRow }
type Props = {
  detailData: Omit<ReturnType<typeof useHairOrderDetailData>, "orderQuery">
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
  if (!o) return <LoadError>Hair order unavailable.</LoadError>
  const cost = o.weightReceived ? Math.round(o.total / o.weightReceived) : 0
  const stale =
    o.pricePerGram !== cost || o.hairAssigned.some((item) => item.profit !== item.soldFor - item.weightInGrams * cost)
  return (
    <div className="recordPage orders orderDetail">
      <div className="recordHeading orderBar">
        <BackLink fallback={<Link to="/hair-orders" />}>Hair orders</BackLink>
        <div className="orderIdentity">
          <h1>Hair order #{o.uid}</h1>
          <OrderState status={o.status} />
        </div>
        <Button className="primary" disabled={recalculatePending} onClick={() => onPanel({ kind: "edit" })}>
          <IconPencil size={15} />
          Edit order
        </Button>
      </div>
      <div className="orderWorkspace">
        <aside className="recordSummary" aria-label="Order summary">
          <div className="orderFacts">
            <dl>
              <div>
                <dt>Client</dt>
                <dd>
                  <Link
                    data-return-row="order-client"
                    to="/customers/$customerId/appointments"
                    params={{ customerId: o.customer.id }}
                  >
                    {o.customer.name}
                  </Link>
                </dd>
              </div>
              <div>
                <dt>Placed</dt>
                <dd>{o.placedAt ? dayjs(o.placedAt).format("D MMM YYYY") : "—"}</dd>
              </div>
              <div>
                <dt>Arrived</dt>
                <dd>{o.arrivedAt ? dayjs(o.arrivedAt).format("D MMM YYYY") : "—"}</dd>
              </div>
              <div>
                <dt>Created by</dt>
                <dd className="orderAuthor">{o.createdBy?.name ?? "Unknown"}</dd>
              </div>
            </dl>
          </div>
          <div className="orderFacts">
            <h2>Remaining stock</h2>
            <OrderStock order={o} />
            <dl>
              <div>
                <dt>Used</dt>
                <dd>{o.weightUsed} g</dd>
              </div>
              <div>
                <dt>Cost per gram</dt>
                <dd>{formatMinor(o.pricePerGram, "EUR")}</dd>
              </div>
              <div>
                <dt>Order total</dt>
                <dd>{formatMinor(o.total, "EUR")}</dd>
              </div>
            </dl>
            {stale && <p role="status">Recalculate to update the cost per gram and profit on existing sales.</p>}
            <Button
              disabled={recalculatePending}
              data-agent-confirm={"Recalculate costs and profits for order #" + o.uid}
              onClick={onRecalculate}
            >
              <IconCalculator size={15} />
              {recalculatePending ? "Recalculating…" : "Recalculate"}
            </Button>
          </div>
        </aside>
        <Tabs defaultValue="assignments">
          <div className="orderViews">
            <TabsList aria-label="Order activity">
              <TabsTab value="assignments">
                Assignments <span>{o.hairAssigned.length}</span>
              </TabsTab>
              <TabsTab value="notes">
                Notes <span>{o.notes.length}</span>
              </TabsTab>
            </TabsList>
            <Button className="primary" disabled={recalculatePending} onClick={() => onPanel({ kind: "assign" })}>
              <IconPlus size={15} />
              Assign hair
            </Button>
          </div>
          <TabsPanel value="assignments">
            {o.hairAssigned.length ? (
              <AssignmentTable rows={o.hairAssigned} disabled={recalculatePending} onPanel={onPanel} />
            ) : (
              <EmptyState compact>No hair assigned yet.</EmptyState>
            )}
          </TabsPanel>
          <TabsPanel value="notes">
            {o.notes.map((note) => (
              <article key={note.id}>
                <div className="note">{note.note}</div>
                <small>
                  {note.createdBy?.name ?? "Unknown"} · {dayjs(note.createdAt).format("D MMM YYYY, HH:mm")}
                </small>
              </article>
            ))}
            {!o.notes.length && <EmptyState compact>No notes.</EmptyState>}
          </TabsPanel>
        </Tabs>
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
const assignmentColumns = [
  ["weightInGrams", "Weight"],
  ["pricePerGram", "Per gram"],
  ["soldFor", "Sold for"],
  ["profit", "Profit"],
] as const

function AssignmentTable({
  rows,
  disabled,
  onPanel,
}: {
  rows: NonNullable<Props["detailData"]["hairOrder"]>["hairAssigned"]
  disabled: boolean
  onPanel: Props["onPanel"]
}) {
  return (
    <table className="allocationTable" aria-label="Hair assignments">
      <thead>
        <tr>
          <th scope="col">Client</th>
          {assignmentColumns.map(([key, label]) => (
            <th key={key} scope="col">
              {label}
            </th>
          ))}
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr {...clickableRow} key={row.id} data-return-row={row.id}>
            <th scope="row" className="saleClient">
              <Link to="/customers/$customerId/appointments" params={{ customerId: row.client.id }}>
                {row.client.name}
              </Link>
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
            </th>
            {assignmentColumns.map(([key, label]) => (
              <td key={key} data-loss={key === "profit" && row.profit < 0}>
                <small>{label}</small>
                {key === "soldFor" ? (
                  <SaleAmountLink sale={row} />
                ) : key === "weightInGrams" ? (
                  row[key] + " g"
                ) : (
                  formatMinor(row[key], "EUR")
                )}
              </td>
            ))}
            <td>
              <div className="allocationActions">
                <Button
                  disabled={disabled}
                  aria-label={"Edit assignment for " + row.client.name + ", row " + (index + 1)}
                  onClick={() => onPanel({ kind: "editSale", row })}
                >
                  <IconPencil size={15} />
                </Button>
                <Button
                  disabled={disabled}
                  aria-label={"Delete assignment for " + row.client.name + ", row " + (index + 1)}
                  onClick={() => onPanel({ kind: "deleteSale", row })}
                >
                  <IconTrash size={15} />
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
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
