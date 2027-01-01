import { type CashTransactionRow } from "@/components/cash-transactions/cash-transactions-table"
import { coerceCashTransactionCurrency } from "@/components/cash-transactions/currency"
import { formatMinor } from "@/lib/currency"
import { ConfirmDelete } from "@/routes/_authenticated/customers/-components/customer-dialogs"

type DeleteCashTransactionDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction: CashTransactionRow
  error?: string
  loading?: boolean
  onDelete: (id: string) => void
}

export function DeleteCashTransactionDialog({
  open,
  onOpenChange,
  transaction,
  error,
  loading,
  onDelete,
}: DeleteCashTransactionDialogProps) {
  return open ? (
    <ConfirmDelete
      error={error}
      title="Delete cash transaction"
      description={
        "Permanently remove " +
        formatMinor(transaction.amount, coerceCashTransactionCurrency(transaction.currency)) +
        " for " +
        transaction.customer.name +
        "?"
      }
      pending={!!loading}
      close={() => onOpenChange(false)}
      remove={() => onDelete(transaction.id)}
    />
  ) : null
}
