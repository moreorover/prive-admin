import { Button } from "@ui-sdk/react/button"
import { useState } from "react"
import { z } from "zod"

import { isCurrency, CURRENCY_OPTIONS, type Currency, currencySymbol } from "@/lib/currency"
import { type SelectOption, withPinnedOption } from "@/lib/resource-pagination"
import { useFields } from "@/lib/use-fields"
import { AmountEntry } from "@/routes/-components/amount-entry"
import { Entry } from "@/routes/-components/console-fields"
import { Pick } from "@/routes/-components/select-field"

const MIN_MINOR_AMOUNT = -2147483648
const MAX_MINOR_AMOUNT = 2147483647
const MIN_MAJOR_AMOUNT = MIN_MINOR_AMOUNT / 100
const MAX_MAJOR_AMOUNT = MAX_MINOR_AMOUNT / 100

export type CashTransactionFormCustomer = {
  id: string
  name: string
}

export type CashTransactionFormValues = {
  customerId: string
  createdAt: string
  description: string
  notes: string
  amountMajor: number
  currency: Currency
}

export type CashTransactionFormSubmit = {
  customerId: string
  createdAt: string
  description: string | null
  notes: string | null
  amount: number
  currency: Currency
}

type CashTransactionFormProps = {
  customers: CashTransactionFormCustomer[]
  customerSearch: string
  onCustomerSearchChange: (search: string) => void
  initialValues: CashTransactionFormValues
  initialCustomerOption?: SelectOption | null
  submitLabel: string
  onSubmit: (values: CashTransactionFormSubmit) => void | Promise<void>
  loading?: boolean
}

export function CashTransactionForm({
  customers,
  customerSearch,
  onCustomerSearchChange,
  initialValues,
  initialCustomerOption,
  submitLabel,
  onSubmit,
  loading,
}: CashTransactionFormProps) {
  const [selectedCustomerOption, setSelectedCustomerOption] = useState<SelectOption | null>(
    initialCustomerOption ?? null,
  )
  const form = useFields(
    initialValues,
    z.object({
      customerId: z.string().min(1, "Customer is required"),
      createdAt: z.iso.date("Date is required"),
      description: z.string().trim().max(120, "Description must be 120 characters or less"),
      notes: z.string().trim().max(1000, "Notes must be 1000 characters or less"),
      amountMajor: z
        .number({ error: "Amount is required" })
        .refine((v) => Math.round(v * 100) !== 0, "Amount cannot be zero")
        .refine(
          (v) => Math.round(v * 100) >= MIN_MINOR_AMOUNT && Math.round(v * 100) <= MAX_MINOR_AMOUNT,
          "Amount is outside the supported range",
        ),
    }),
  )
  const customerOptions = withPinnedOption(
    customers.map((customer) => ({ value: customer.id, label: customer.name })),
    selectedCustomerOption ?? initialCustomerOption,
  )

  return (
    <form
      onSubmit={form.submit(async (values) => {
        await onSubmit({
          customerId: values.customerId,
          createdAt: values.createdAt,
          description: values.description.trim() || null,
          notes: values.notes.trim() || null,
          amount: Math.round(values.amountMajor * 100),
          currency: values.currency,
        })
      })}
    >
      <div className="opStack">
        <Pick
          label="Customer"
          placeholder="Select a customer..."
          value={form.values.customerId}
          data={customerOptions}
          searchable={true}
          onChange={(value) => {
            form.set("customerId", value ?? "")
            const option = customerOptions.find((candidate) => candidate.value === value)
            if (option) setSelectedCustomerOption(option)
          }}
          searchValue={customerSearch}
          onSearchChange={onCustomerSearchChange}
          error={form.errors.customerId}
        />
        <Entry label="Date" {...form.field("createdAt")} type="date" />
        <Entry
          label="Description"
          placeholder="Description (optional)"
          maxLength={120}
          {...form.field("description")}
        />
        <Entry label="Notes" placeholder="Notes (optional)" maxLength={1000} {...form.field("notes")} multiline />
        <Pick
          label="Currency"
          data={CURRENCY_OPTIONS}
          value={form.values.currency}
          onChange={(value) => {
            if (isCurrency(value)) form.set("currency", value)
          }}
        />
        <AmountEntry
          label="Signed amount"
          prefix={currencySymbol(form.values.currency)}
          min={MIN_MAJOR_AMOUNT}
          max={MAX_MAJOR_AMOUNT}
          value={form.values.amountMajor}
          error={form.errors.amountMajor}
          onChange={(value) => form.set("amountMajor", typeof value === "number" ? value : Number.NaN)}
        />
        <div className="opEnd">
          <Button type="submit" disabled={loading} aria-busy={loading} className="primary">
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}
