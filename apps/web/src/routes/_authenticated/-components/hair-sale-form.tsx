import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"
import { useState } from "react"

import type { HairAssignedRow } from "@/components/hair-assigned/row"

import { formatMinor } from "@/lib/currency"
import { hairAmount } from "@/lib/hair-amount"
import { FormActions } from "@/routes/-components/form-actions"
import { FormField } from "@/routes/-components/form-field"

import type { DetailProps } from "../appointments/-components/appointment-detail-page"

import { ChoiceField } from "../../-components/desk-choice"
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
  const { total: soldFor, weightError, priceError } = hairAmount(weight, price)
  const valid = row ? !weightError && !priceError && (!individual || !!date) : !!chosen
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
            <FormField label="Sale date" error={!date ? "Date is required" : undefined}>
              <Input type="date" name="soldAt" required value={date} onValueChange={setDate} />
            </FormField>
          )}
          <FormField label="Weight (grams)" error={weightError}>
            <Input name="weight" inputMode="numeric" value={weight} onValueChange={setWeight} />
          </FormField>
          <FormField label="Sold for (€)" error={priceError}>
            <Input name="price" inputMode="decimal" value={price} onValueChange={setPrice} />
          </FormField>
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
  if (data.ordersError) return <span role="alert">Could not load hair orders.</span>
  if (data.availableHairOrdersLoading) return <span role="status">Loading orders…</span>
  if (!options.length) return <span role="status">No orders available.</span>
  return (
    <ChoiceField
      label="Hair order"
      options={options}
      value={chosen}
      change={(o) => setOrder(o.id)}
      placeholder="Select hair order"
    />
  )
}
