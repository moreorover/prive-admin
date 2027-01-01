import type { StatementEntry } from "@/components/bank-transactions/types"

import { formatMinor, type Currency } from "@/lib/currency"

export function TransactionAmount({ entry }: { entry: StatementEntry }) {
  const credit = entry.direction === "C"
  return (
    <span className="transactionAmount" data-credit={credit}>
      {credit ? "+" : "−"}
      {formatMinor(entry.amount, entry.currency as Currency)} <small>{entry.currency}</small>
    </span>
  )
}
