import { IconUpload } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Suspense } from "react"

import type { BankTransactionImportProps } from "@/components/bank-transactions/types"
import type { TransactionReview } from "@/components/bank-transactions/types"

import Loader from "@/components/loader"
import { Results, EmptyState } from "@/components/page-state"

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
  onRetry,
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
  onRetry?: () => void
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
          <ResultCount result={result} page={search.page} />
        </TransactionFilters>
        <div className="ledgerResults" aria-busy={isFetching}>
          <Results
            resource="bank transactions"
            ready={!!result}
            failed={!!error}
            updating={isFetching}
            onRetry={onRetry}
          >
            {result?.items.length ? (
              <TransactionRows {...review} entries={result.items} />
            ) : (
              <EmptyResults search={search} onPageChange={onPageChange} />
            )}
          </Results>
        </div>
        {result && result.items.length > 0 && result.totalCount > result.pageSize && (
          <Pages count={totalCount} page={search.page} size={result.pageSize} change={onPageChange} />
        )}
      </div>
    </DirectoryLayout>
  )
}

function ResultCount({ result, page }: { result?: BankTransactionsResult; page: number }) {
  const totalCount = result?.totalCount ?? 0
  return (
    <div className="ledgerCount" role="status">
      {result && (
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
    <EmptyState>
      <strong>No transactions found</strong>
      {search.page > 1 ? (
        <Button onClick={() => onPageChange(1)}>Return to first page</Button>
      ) : (
        <span>
          {search.ignored ? "No ignored transactions match this view." : "Try another account, date range or search."}
        </span>
      )}
    </EmptyState>
  )
}
