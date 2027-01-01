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
import "./transaction-toolbar.css"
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
        <div className="pageHeading ledgerHeading">
          <h1>Bank transactions</h1>
          {importAction && (
            <Button onClick={importAction.onOpen}>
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
        <TransactionFilters options={options} values={search} onChange={onFiltersChange}>
          <ResultCount result={result} isFetching={isFetching} error={error} page={search.page} />
        </TransactionFilters>
        <div className="ledgerResults" aria-busy={isFetching}>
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
            <EmptyResults search={search} onPageChange={onPageChange} />
          )}
        </div>
        {result && result.items.length > 0 && result.totalCount > result.pageSize && (
          <Pages count={totalCount} page={search.page} size={result.pageSize} change={onPageChange} />
        )}
      </div>
    </DirectoryLayout>
  )
}

function ResultCount({
  result,
  isFetching,
  error,
  page,
}: {
  result?: BankTransactionsResult
  isFetching: boolean
  error: string | null
  page: number
}) {
  const totalCount = result?.totalCount ?? 0
  return (
    <div className="ledgerCount" role="status">
      {result && !error && (
        <>
          <span>
            {totalCount} {totalCount === 1 ? "transaction" : "transactions"}
          </span>
          {totalCount > result.pageSize && (
            <span>
              Page {page} of {Math.ceil(totalCount / result.pageSize)}
            </span>
          )}
        </>
      )}
      {result && isFetching && <span>Updating…</span>}
    </div>
  )
}

function EmptyResults({
  search,
  onPageChange,
}: {
  search: BankTransactionsSearch
  onPageChange: (page: number) => void
}) {
  return (
    <div className="empty">
      <strong>No transactions found</strong>
      {search.page > 1 ? (
        <Button onClick={() => onPageChange(1)}>Return to first page</Button>
      ) : (
        <span>
          {search.ignored ? "No ignored transactions match this view." : "Try another account, date range or search."}
        </span>
      )}
    </div>
  )
}
