import { IconUpload } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Suspense } from "react"

import type { BankTransactionImportProps } from "@/components/bank-transactions/types"
import type { TransactionReview } from "@/components/bank-transactions/types"

import Loader from "@/components/loader"

import type {
  BankTransactionsFilters,
  BankTransactionsOptions,
  BankTransactionsResult,
  BankTransactionsSearch,
} from "../-data/bank-transactions-data"

import { Pages } from "../customers/-components/customer-controls"
import { DirectoryLayout } from "./directory-layout"
import { StatementImport } from "./transaction-dialogs"
import { TransactionFilters } from "./transaction-filters"
import "./bank-transactions.css"
import { TransactionRows } from "./transaction-rows"

export function BankTransactionsPage({
  isAdmin,
  search,
  importAction,
  options,
  result,
  isFetching,
  error,
  review,
  onFiltersChange,
  onPageChange,
}: {
  isAdmin: boolean
  importAction?: BankTransactionImportProps & { opened: boolean; onOpen: () => void }
  search: BankTransactionsSearch
  options: BankTransactionsOptions
  result: BankTransactionsResult | undefined
  isFetching: boolean
  error: string | null
  review: TransactionReview & {
    attachmentError?: string
    deleting?: string | null
    onDeleting: (id: string | null) => void
  }
  onFiltersChange: (filters: BankTransactionsFilters) => void
  onPageChange: (page: number) => void
}) {
  const totalCount = result?.totalCount ?? 0

  return (
    <DirectoryLayout title="Bank transactions" isAdmin={isAdmin}>
      <div className="bankDesk">
        <div className="title">
          <h1>Bank transactions</h1>
          {importAction && (
            <Button className="primary" onClick={importAction.onOpen}>
              <IconUpload size={15} />
              Import CSV
            </Button>
          )}
        </div>
        {importAction?.opened && (
          <Suspense fallback={<Loader />}>
            <StatementImport {...importAction} />
          </Suspense>
        )}
        <TransactionFilters options={options} values={search} onChange={onFiltersChange} />
        <div className="bankCount">
          <h2>Transactions</h2>
          <span>
            {totalCount} {totalCount === 1 ? "transaction" : "transactions"}
          </span>
          {result && totalCount > result.pageSize && (
            <span>
              Page {search.page} of {Math.ceil(totalCount / result.pageSize)}
            </span>
          )}
        </div>
        <div className="records" aria-busy={isFetching}>
          {error ? (
            <div className="empty" role="alert">
              Unable to load bank transactions. {error}
            </div>
          ) : result?.items.length ? (
            <TransactionRows {...review} entries={result.items} />
          ) : isFetching ? (
            <div className="empty" role="status">
              Loading transactions…
            </div>
          ) : (
            <div className="empty">
              <strong>No transactions found</strong>Try changing the filters to see more transactions.
            </div>
          )}
        </div>
        {result && result.totalCount > result.pageSize && (
          <Pages count={totalCount} page={search.page} size={result.pageSize} change={onPageChange} />
        )}
      </div>
    </DirectoryLayout>
  )
}
