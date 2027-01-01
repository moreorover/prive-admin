import dayjs from "dayjs"

import {
  CashTransactionForm,
  type CashTransactionFormCustomer,
  type CashTransactionFormSubmit,
} from "@/components/cash-transactions/cash-transaction-form"
import { type CashTransactionRow } from "@/components/cash-transactions/cash-transactions-table"
import { coerceCashTransactionCurrency } from "@/components/cash-transactions/currency"
import { type SelectOption } from "@/lib/resource-pagination"
import { Sheet } from "@/routes/-components/console-sheet"

type EditCashTransactionDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction: CashTransactionRow
  customers: CashTransactionFormCustomer[]
  customerSearch: string
  onCustomerSearchChange: (value: string) => void
  error?: string
  customersPending?: boolean
  loading?: boolean
  onUpdate: (values: EditCashTransactionSubmit) => void
}

type EditCashTransactionSubmit = CashTransactionFormSubmit & {
  id: string
}

export function EditCashTransactionDialog({
  open,
  onOpenChange,
  transaction,
  customers,
  customerSearch,
  onCustomerSearchChange,
  error,
  customersPending,
  loading,
  onUpdate,
}: EditCashTransactionDialogProps) {
  const initialCustomerOption: SelectOption | null = transaction.customer
    ? { value: transaction.customer.id, label: transaction.customer.name }
    : null

  const initialCurrency = coerceCashTransactionCurrency(transaction.currency)

  return (
    <Sheet
      error={error}
      title="Edit cash transaction"
      opened={open}
      onClose={() => onOpenChange(false)}
      pending={loading}
    >
      {customersPending && !error && <p role="status">Loading customers…</p>}
      <CashTransactionForm
        onClose={() => onOpenChange(false)}
        key={transaction.id}
        customers={customers}
        customerSearch={customerSearch}
        onCustomerSearchChange={onCustomerSearchChange}
        initialCustomerOption={initialCustomerOption}
        initialValues={{
          customerId: transaction.customerId,
          createdAt: dayjs(transaction.createdAt).format("YYYY-MM-DD"),
          description: transaction.description ?? "",
          notes: transaction.notes ?? "",
          amountMajor: transaction.amount / 100,
          currency: initialCurrency,
        }}
        submitLabel="Save changes"
        loading={loading}
        onSubmit={(values) => {
          onUpdate({ ...values, id: transaction.id })
        }}
      />
    </Sheet>
  )
}
