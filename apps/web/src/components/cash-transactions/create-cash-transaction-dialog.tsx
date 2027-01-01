import dayjs from "dayjs"

import {
  CashTransactionForm,
  type CashTransactionFormCustomer,
  type CashTransactionFormSubmit,
} from "@/components/cash-transactions/cash-transaction-form"
import { Sheet } from "@/routes/-components/console-sheet"

type CreateCashTransactionDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  customers: CashTransactionFormCustomer[]
  customerSearch: string
  onCustomerSearchChange: (value: string) => void
  error?: string
  customersPending?: boolean
  loading?: boolean
  onCreate: (values: CashTransactionFormSubmit) => void
}

export function CreateCashTransactionDialog({
  open,
  onOpenChange,
  customers,
  customerSearch,
  onCustomerSearchChange,
  error,
  customersPending,
  loading,
  onCreate,
}: CreateCashTransactionDialogProps) {
  return (
    <Sheet
      error={error}
      title="New cash transaction"
      opened={open}
      onClose={() => onOpenChange(false)}
      pending={loading}
    >
      {customersPending && !error && <p role="status">Loading customers…</p>}
      <CashTransactionForm
        onClose={() => onOpenChange(false)}
        customers={customers}
        customerSearch={customerSearch}
        onCustomerSearchChange={onCustomerSearchChange}
        initialValues={{
          customerId: "",
          createdAt: dayjs().format("YYYY-MM-DD"),
          description: "",
          notes: "",
          amountMajor: 0,
          currency: "EUR",
        }}
        submitLabel="Create transaction"
        loading={loading}
        onSubmit={onCreate}
      />
    </Sheet>
  )
}
