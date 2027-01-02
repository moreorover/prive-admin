import type { ComponentProps } from "react"

import { IconPlus } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { useState } from "react"

import { CashTransactionsTable, type CashTransactionRow } from "@/components/cash-transactions/cash-transactions-table"
import { CreateCashTransactionDialog } from "@/components/cash-transactions/create-cash-transaction-dialog"
import { DeleteCashTransactionDialog } from "@/components/cash-transactions/delete-cash-transaction-dialog"
import { EditCashTransactionDialog } from "@/components/cash-transactions/edit-cash-transaction-dialog"
import { Results } from "@/components/page-state"
import { dateRangeError } from "@/lib/date-range-error"
import { type SelectOption, withPinnedOption } from "@/lib/resource-pagination"
import { Entry } from "@/routes/-components/console-fields"
import { HeadingBar, Toolbar } from "@/routes/-components/console-layout"
import { Pick } from "@/routes/-components/select-field"

import {
  CASH_TRANSACTIONS_PAGE_SIZE,
  type CashTransactionDirection,
  type CashTransactionCurrencyFilter,
  type CashTransactionFilters,
} from "../-data/cash-data"

type CustomersData = { items: { id: string; name: string }[] }
type CashTransactionsData = { items: CashTransactionRow[]; totalCount: number }

export function CashPage({
  createOpen,
  setCreateOpen,
  editing,
  setEditing,
  deleting,
  setDeleting,
  page,
  filters,
  customersData,
  createCustomersData,
  editCustomersData,
  result,
  isFetching,
  failed,
  onRetry,
  customerSearch,
  createCustomerSearch,
  editCustomerSearch,
  createError,
  updateError,
  deleteError,
  createCustomersError,
  editCustomersError,
  createPending,
  updatePending,
  deletePending,
  onPageChange,
  onFiltersChange,
  onCustomerSearchChange,
  onCreateCustomerSearchChange,
  onEditCustomerSearchChange,
  onCreate,
  onUpdate,
  onDelete,
}: {
  createOpen: boolean
  setCreateOpen: (v: boolean) => void
  editing: CashTransactionRow | null
  setEditing: (v: CashTransactionRow | null) => void
  deleting: CashTransactionRow | null
  setDeleting: (v: CashTransactionRow | null) => void
  page: number
  filters: CashTransactionFilters
  customersData: CustomersData | undefined
  createCustomersData: CustomersData | undefined
  editCustomersData: CustomersData | undefined
  result: CashTransactionsData | undefined
  isFetching: boolean
  failed?: boolean
  onRetry?: () => void
  customerSearch: string
  createCustomerSearch: string
  editCustomerSearch: string
  createError?: string
  updateError?: string
  deleteError?: string
  createCustomersError?: boolean
  editCustomersError?: boolean
  createPending: boolean
  updatePending: boolean
  deletePending: boolean
  onPageChange: (page: number) => void
  onFiltersChange: (filters: Partial<CashTransactionFilters>) => void
  onCustomerSearchChange: (search: string) => void
  onCreateCustomerSearchChange: (search: string) => void
  onEditCustomerSearchChange: (search: string) => void
  onCreate: ComponentProps<typeof CreateCashTransactionDialog>["onCreate"]
  onUpdate: ComponentProps<typeof EditCashTransactionDialog>["onUpdate"]
  onDelete: (id: string) => void
}) {
  const [selectedCustomerOption, setSelectedCustomerOption] = useState<SelectOption | null>(null)

  const [expanded, setExpanded] = useState(false)
  const count = [
    filters.customerId,
    filters.currency,
    filters.direction !== "all",
    filters.dateFrom,
    filters.dateTo,
  ].filter(Boolean).length
  const customers = customersData?.items ?? []
  const createCustomers = createCustomersData?.items ?? []
  const editCustomers = editCustomersData?.items ?? []
  const customerOptions = withPinnedOption(
    customers.map((customer) => ({ value: customer.id, label: customer.name })),
    selectedCustomerOption,
  )
  const totalCount = result?.totalCount ?? 0

  return (
    <div className="opScreen cashDesk" data-expanded={expanded}>
      <HeadingBar
        title="Cash"
        count={result ? `${totalCount} transaction${totalCount === 1 ? "" : "s"}` : undefined}
        actions={
          <Button onClick={() => setCreateOpen(true)} className="primary">
            {<IconPlus size={14} />}
            New transaction
          </Button>
        }
      />

      <Toolbar>
        <Entry
          label="Search"
          placeholder="Find transactions"
          value={filters.search}
          onChange={(event) => {
            onFiltersChange({ search: event })
          }}
        />
        <Button className="cashFilters" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          Filters{count ? " (" + count + ")" : ""}
        </Button>
        <Pick
          label="Customer"
          placeholder="All customers"
          value={filters.customerId}
          clearable={true}
          data={customerOptions}
          searchable={true}
          onChange={(value) => {
            onFiltersChange({ customerId: value ?? "" })
            const option = customerOptions.find((candidate) => candidate.value === value)
            setSelectedCustomerOption(option ?? null)
          }}
          searchValue={customerSearch}
          onSearchChange={onCustomerSearchChange}
        />
        <Pick
          label="Currency"
          value={filters.currency}
          data={[
            { value: "", label: "All" },
            { value: "EUR", label: "EUR" },
            { value: "GBP", label: "GBP" },
          ]}
          onChange={(event) => {
            onFiltersChange({ currency: event as CashTransactionCurrencyFilter })
          }}
        />
        <Pick
          label="Direction"
          value={filters.direction}
          data={[
            { value: "all", label: "All" },
            { value: "received", label: "Received" },
            { value: "paid", label: "Paid" },
          ]}
          onChange={(event) => {
            onFiltersChange({ direction: event as CashTransactionDirection })
          }}
        />
        <Entry
          label="From"
          max={filters.dateTo || undefined}
          value={filters.dateFrom}
          onChange={(value) => {
            onFiltersChange({ dateFrom: value ?? "" })
          }}
          type="date"
        />
        <Entry
          label="To"
          min={filters.dateFrom || undefined}
          error={dateRangeError(filters.dateFrom, filters.dateTo)}
          value={filters.dateTo}
          onChange={(value) => {
            onFiltersChange({ dateTo: value ?? "" })
          }}
          type="date"
        />
        <Button
          disabled={!count && !filters.search}
          onClick={() => {
            onCustomerSearchChange("")
            setSelectedCustomerOption(null)
            onFiltersChange({ customerId: "", search: "", direction: "all", currency: "", dateFrom: "", dateTo: "" })
          }}
        >
          Clear filters
        </Button>
      </Toolbar>

      <div>
        <Results
          resource="cash transactions"
          ready={!!result}
          failed={!!failed}
          updating={isFetching}
          onRetry={onRetry}
        >
          <div className="opTable">
            <CashTransactionsTable items={result?.items ?? []}>
              <CashTransactionsTable.Date />
              <CashTransactionsTable.Customer />
              <CashTransactionsTable.Description />
              <CashTransactionsTable.Amount />
              <CashTransactionsTable.CreatedBy />
              <CashTransactionsTable.Actions onEdit={setEditing} onDelete={setDeleting} />
              <CashTransactionsTable.Pagination
                page={page}
                pageSize={CASH_TRANSACTIONS_PAGE_SIZE}
                itemCount={result?.items.length ?? 0}
                totalCount={totalCount}
                onChange={onPageChange}
              />
            </CashTransactionsTable>
          </div>
        </Results>
      </div>

      <CreateCashTransactionDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        customers={createCustomers}
        customerSearch={createCustomerSearch}
        onCustomerSearchChange={onCreateCustomerSearchChange}
        loading={createPending}
        {...customerFeedback(createCustomersData, createCustomersError, createError)}
        onCreate={onCreate}
      />
      {editing ? (
        <EditCashTransactionDialog
          open={!!editing}
          onOpenChange={(open) => {
            if (!open) setEditing(null)
          }}
          transaction={editing}
          customers={editCustomers}
          customerSearch={editCustomerSearch}
          onCustomerSearchChange={onEditCustomerSearchChange}
          loading={updatePending}
          {...customerFeedback(editCustomersData, editCustomersError, updateError)}
          onUpdate={onUpdate}
        />
      ) : null}
      {deleting ? (
        <DeleteCashTransactionDialog
          open={!!deleting}
          onOpenChange={(open) => {
            if (!open) setDeleting(null)
          }}
          transaction={deleting}
          loading={deletePending}
          error={deleteError}
          onDelete={onDelete}
        />
      ) : null}
    </div>
  )
}

function customerFeedback(data?: CustomersData, failed?: boolean, error?: string) {
  return {
    error: error ?? (failed ? "Could not load customers. Reopen to retry." : undefined),
    customersPending: !data && !failed,
  }
}
