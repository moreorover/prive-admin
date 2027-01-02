import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { useDebounce, useDebouncedCallback } from "use-debounce"

import type { CashTransactionRow } from "@/components/cash-transactions/cash-transactions-table"

import { useSearchDraft } from "@/lib/use-search-draft"
import { trpc } from "@/utils/trpc"

import { useCashTransactionActions } from "./-actions/cash-transaction-actions"
import { CashPage } from "./-components/cash-page"
import {
  cashSearch,
  cashListInput,
  type CashTransactionFilters,
  defaultCashCustomersListInput,
} from "./-data/cash-data"

const searchDebounceMs = 300

function cashOptions(input: ReturnType<typeof cashListInput>) {
  return trpc.cashTransactions.list.queryOptions(input, { placeholderData: (previousData) => previousData })
}

export const Route = createFileRoute("/_authenticated/cash")({
  component: RouteComponent,
  validateSearch: cashSearch,
  loaderDeps: ({ search }) => cashListInput(search),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(cashOptions(deps)),
      context.queryClient.ensureQueryData(
        trpc.customers.list.queryOptions({
          ...defaultCashCustomersListInput,
        }),
      ),
    ])
  },
})

function RouteComponent() {
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<CashTransactionRow | null>(null)
  const [deleting, setDeleting] = useState<CashTransactionRow | null>(null)
  const navigate = Route.useNavigate()
  const input = Route.useLoaderDeps()
  const { page } = input
  const submitSearch = useDebouncedCallback((value: string) => {
    void navigate({ search: (current) => ({ ...current, search: value || undefined, page: 1 }), replace: true })
  }, searchDebounceMs)
  const [search, setSearch] = useSearchDraft(Route.useSearch().search ?? "", submitSearch)
  const filters: CashTransactionFilters = {
    search,
    customerId: input.customerId ?? "",
    currency: input.currency ?? "",
    direction: input.direction,
    dateFrom: input.dateFrom ?? "",
    dateTo: input.dateTo ?? "",
  }
  function showPage(page: number, next = filters) {
    submitSearch.cancel()
    void navigate({
      replace: true,
      search: {
        page,
        search: next.search || undefined,
        customerId: next.customerId || undefined,
        currency: next.currency || undefined,
        direction: next.direction === "all" ? undefined : next.direction,
        dateFrom: next.dateFrom || undefined,
        dateTo: next.dateTo || undefined,
      },
    })
  }
  const [customerSearch, setCustomerSearch] = useState("")
  const [createCustomerSearch, setCreateCustomerSearch] = useState("")
  const [editCustomerSearch, setEditCustomerSearch] = useState("")
  const [debouncedCustomerSearch] = useDebounce(customerSearch, searchDebounceMs)
  const [debouncedCreateCustomerSearch] = useDebounce(createCustomerSearch, searchDebounceMs)
  const [debouncedEditCustomerSearch] = useDebounce(editCustomerSearch, searchDebounceMs)
  const customersData = useQuery(
    trpc.customers.list.queryOptions({
      ...defaultCashCustomersListInput,
      search: debouncedCustomerSearch.trim() || undefined,
    }),
  ).data
  const createCustomersData = useQuery({
    ...trpc.customers.list.queryOptions({
      ...defaultCashCustomersListInput,
      search: debouncedCreateCustomerSearch.trim() || undefined,
    }),
    enabled: createOpen,
  })
  const editCustomersData = useQuery({
    ...trpc.customers.list.queryOptions({
      ...defaultCashCustomersListInput,
      search: debouncedEditCustomerSearch.trim() || undefined,
    }),
    enabled: !!editing,
  })
  const cashTransactionsQuery = useQuery(cashOptions(input))
  const cashActions = useCashTransactionActions({
    onCreated: () => setCreateOpen(false),
    onUpdated: () => setEditing(null),
    onDeleted: () => {
      setDeleting(null)
      if (page > 1 && cashTransactionsQuery.data?.items.length === 1) showPage(page - 1)
    },
  })

  const updateFilters = (nextFilters: Partial<CashTransactionFilters>) => {
    if (nextFilters.search !== undefined) {
      setSearch(nextFilters.search)
      if (Object.keys(nextFilters).length === 1) {
        submitSearch(nextFilters.search)
        return
      }
    }
    showPage(1, { ...filters, ...nextFilters })
  }

  return (
    <CashPage
      createOpen={createOpen}
      setCreateOpen={(value) => {
        if (!value) cashActions.createCashTransaction.reset()
        setCreateOpen(value)
      }}
      createError={cashActions.createCashTransaction.error?.message}
      editing={editing}
      setEditing={(value) => {
        if (!value) cashActions.updateCashTransaction.reset()
        setEditing(value)
      }}
      updateError={cashActions.updateCashTransaction.error?.message}
      deleting={deleting}
      setDeleting={(value) => {
        if (!value) cashActions.deleteCashTransaction.reset()
        setDeleting(value)
      }}
      deleteError={cashActions.deleteCashTransaction.error?.message}
      page={page}
      filters={filters}
      customersData={customersData}
      createCustomersData={createCustomersData.data}
      createCustomersError={createCustomersData.isError}
      editCustomersData={editCustomersData.data}
      editCustomersError={editCustomersData.isError}
      result={cashTransactionsQuery.data}
      isFetching={cashTransactionsQuery.isFetching}
      failed={cashTransactionsQuery.isError}
      onRetry={() => void cashTransactionsQuery.refetch()}
      customerSearch={customerSearch}
      createCustomerSearch={createCustomerSearch}
      editCustomerSearch={editCustomerSearch}
      createPending={cashActions.createCashTransaction.isPending}
      updatePending={cashActions.updateCashTransaction.isPending}
      deletePending={cashActions.deleteCashTransaction.isPending}
      onPageChange={showPage}
      onFiltersChange={updateFilters}
      onCustomerSearchChange={setCustomerSearch}
      onCreateCustomerSearchChange={setCreateCustomerSearch}
      onEditCustomerSearchChange={setEditCustomerSearch}
      onCreate={(values) => cashActions.createCashTransaction.mutate(values)}
      onUpdate={(values) => cashActions.updateCashTransaction.mutate(values)}
      onDelete={(id) => cashActions.deleteCashTransaction.mutate({ id })}
    />
  )
}
