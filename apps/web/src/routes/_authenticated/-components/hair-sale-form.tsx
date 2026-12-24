import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"
import { useState } from "react"

import type { HairAssignedRow } from "@/components/hair-assigned/row"

import { formatMinor } from "@/lib/currency"

import type { DetailProps } from "../appointments/-components/appointment-detail-page"

import { Choice } from "../../-components/desk-choice"
import { FormActions } from "../appointments/-components/appointment-edit-modals"
function saleAmount(weight: string, price: string) {
  const [whole, fraction = ""] = price.split(/[.,]/)
  const soldFor = Number(whole + fraction.padEnd(2, "0"))
  const validAmount =
    /^\d+$/.test(weight) &&
    Number.isSafeInteger(Number(weight)) &&
    /^\d+([.,]\d{0,2})?$/.test(price) &&
    Number.isSafeInteger(soldFor)
  return { soldFor, validAmount }
}

function useSaleFields(row: HairAssignedRow | null) {
  const [date, setDate] = useState(() => dayjs(row?.soldAt ?? undefined).format("YYYY-MM-DD"))
  const [weight, setWeight] = useState(() => String(row?.weightInGrams ?? 0))
  const [price, setPrice] = useState(() => formatMinor(row?.soldFor ?? 0, "EUR").slice(1))
  return { date, setDate, weight, setWeight, price, setPrice }
}

export function HairForm({
  row,
  detailData: d,
  pending,
  onUpdateHairAssigned,
  onCreate,
  close,
  initialOrderId = "",
  individual = false,
}: {
  row: HairAssignedRow | null
  detailData: Pick<DetailProps["detailData"], "availableHairOrders" | "availableHairOrdersLoading" | "ordersError">
  pending: boolean
  onUpdateHairAssigned: (values: { id: string; weightInGrams: number; soldFor: number; soldAt?: Date }) => void
  onCreate: (order: string) => void
  close: () => void
  initialOrderId?: string
  individual?: boolean
}) {
  const { date, setDate, weight, setWeight, price, setPrice } = useSaleFields(row)
  const [order, setOrder] = useState(initialOrderId)
  const options = d.availableHairOrders.map((o) => ({
    id: o.id,
    name:
      "#" +
      o.uid +
      " · " +
      o.customer.name +
      " · " +
      (o.weightReceived - o.weightUsed) +
      " of " +
      o.weightReceived +
      " g left",
  }))
  const chosen = options.find((o) => o.id === order)
  const { soldFor, validAmount } = saleAmount(weight, price)
  const valid = row ? validAmount && (!individual || !!date) : !!chosen
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid || pending) return
        if (row)
          onUpdateHairAssigned({
            id: row.id,
            weightInGrams: Number(weight),
            soldFor,
            ...(individual ? { soldAt: dayjs(date).toDate() } : {}),
          })
        else onCreate(order)
      }}
    >
      {row ? (
        <>
          {individual && (
            <Field>
              <FieldLabel>Sale date</FieldLabel>
              <Input type="date" name="soldAt" required value={date} onValueChange={setDate} />
            </Field>
          )}
          <Field>
            <FieldLabel>Weight (grams)</FieldLabel>
            <Input name="weight" inputMode="numeric" value={weight} onValueChange={setWeight} />
          </Field>
          <Field>
            <FieldLabel>Sold for (€)</FieldLabel>
            <Input name="price" inputMode="decimal" value={price} onValueChange={setPrice} />
          </Field>
          {!valid && <span role="alert">Enter whole grams and a nonnegative price with up to two decimal places.</span>}
        </>
      ) : (
        <OrderPicker data={d} options={options} chosen={chosen} setOrder={setOrder} />
      )}
      <FormActions pending={pending} disabled={!valid} label={row ? "Save changes" : "Assign hair"} onClose={close} />
    </form>
  )
}

function OrderPicker({
  data,
  options,
  chosen,
  setOrder,
}: {
  data: Pick<DetailProps["detailData"], "availableHairOrdersLoading" | "ordersError">
  options: { id: string; name: string }[]
  chosen?: { id: string; name: string }
  setOrder: (id: string) => void
}) {
  if (data.ordersError) return "Could not load hair orders."
  if (data.availableHairOrdersLoading) return "Loading orders…"
  if (!options.length) return "No orders available."
  return (
    <Choice
      label="Hair order"
      options={options}
      value={chosen}
      change={(o) => setOrder(o.id)}
      placeholder="Select hair order"
    />
  )
}
