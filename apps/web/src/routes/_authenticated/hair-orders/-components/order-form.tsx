import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { useState } from "react"

import { formatMinor } from "@/lib/currency"

import type { useOrderCustomers } from "../-data/order-list"
import type { Person } from "../../../-data/desk"

import { Choice } from "../../../-components/desk-choice"
import { FormActions } from "../../appointments/-components/appointment-edit-modals"
import { Editor } from "../../customers/-components/customer-controls"
import { statuses } from "./order-statuses"

export type Customers = Omit<ReturnType<typeof useOrderCustomers>, "options"> & { options: Person[] }
export type OrderValues = {
  customerId: string
  placedAt: string | null
  arrivedAt: string | null
  status: "PENDING" | "COMPLETED"
  weightReceived: number
  weightUsed: number
  total: number
}
export function CustomerChoice({
  customers,
  customer,
  change,
}: {
  customers: Customers
  customer?: Person
  change: (value: Person) => void
}) {
  return (
    <Choice
      label="Customer"
      placeholder="Select customer"
      value={customer}
      options={customers.options}
      change={change}
      remote={{ ...customers, resource: "customer" }}
    />
  )
}
type Existing = Omit<OrderValues, "status"> & { uid: number; status: string; customer: Person }
type Props = ({ order: Existing; customers?: never } | { order?: never; customers: Customers }) & {
  pending: boolean
  error?: string
  close: () => void
  save: (values: OrderValues) => void
}
function orderIssue(weight: string, used: number, price: string, total: number) {
  return !/^\d+$/.test(weight) || !Number.isSafeInteger(Number(weight))
    ? "Enter a whole number of grams."
    : Number(weight) < used
      ? "Received weight cannot be less than the " + used + " g already used."
      : !/^\d+([.,]\d{0,2})?$/.test(price) || !Number.isSafeInteger(total)
        ? "Enter a nonnegative amount with up to two decimal places."
        : null
}

export function OrderForm({ order, customers, pending, error, close, save }: Props) {
  const [selectedCustomer, setCustomer] = useState<Person>()
  const customer = order?.customer ?? selectedCustomer
  const [placed, setPlaced] = useState(() => order?.placedAt?.slice(0, 10) ?? "")
  const [arrived, setArrived] = useState(() => order?.arrivedAt?.slice(0, 10) ?? "")
  const [status, setStatus] = useState(() => (order?.status === "COMPLETED" ? statuses[1] : statuses[0]))
  const [weight, setWeight] = useState(() => String(order?.weightReceived ?? 0))
  const [price, setPrice] = useState(() => formatMinor(order?.total ?? 0, "EUR").slice(1))
  const [whole, fraction = ""] = price.split(/[.,]/)
  const total = Number(whole + fraction.padEnd(2, "0"))
  const used = order?.weightUsed ?? 0
  const issue = orderIssue(weight, used, price, total)
  return (
    <Editor
      title={order ? "Edit order #" + order.uid : "New hair order"}
      description={order ? order.customer.name + " · " + used + " g used" : "New orders start as pending."}
      pending={pending}
      error={error ?? customers?.error}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!issue && customer && !pending)
            save({
              customerId: customer.id,
              placedAt: placed || null,
              arrivedAt: arrived || null,
              status: status.id,
              weightReceived: Number(weight),
              weightUsed: used,
              total,
            })
        }}
      >
        {customers ? (
          <CustomerChoice customer={customer} customers={customers} change={setCustomer} />
        ) : (
          <Choice
            label="Status"
            placeholder="Status"
            options={[...statuses]}
            value={status}
            change={(option) => setStatus(option.id === "COMPLETED" ? statuses[1] : statuses[0])}
          />
        )}
        <Field>
          <FieldLabel>Placed on</FieldLabel>
          <Input type="date" name="placedAt" value={placed} onValueChange={setPlaced} />
        </Field>
        {order && (
          <Field>
            <FieldLabel>Arrived on</FieldLabel>
            <Input type="date" name="arrivedAt" value={arrived} onValueChange={setArrived} />
          </Field>
        )}
        <div className="orderNumbers">
          <Field>
            <FieldLabel>Received (g)</FieldLabel>
            <Input inputMode="numeric" name="weightReceived" value={weight} onValueChange={setWeight} required />
          </Field>
          <Field>
            <FieldLabel>Total (€)</FieldLabel>
            <Input inputMode="decimal" name="total" value={price} onValueChange={setPrice} required />
          </Field>
        </div>
        {issue && <span role="alert">{issue}</span>}
        <FormActions
          pending={pending}
          disabled={!customer || !!issue}
          onClose={close}
          label={order ? "Save changes" : "Create order"}
        />
      </form>
    </Editor>
  )
}
