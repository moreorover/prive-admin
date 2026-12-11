import { useDebouncedValue } from "@mantine/hooks"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"

import { trpc } from "@/utils/trpc"

import { useCashTransactionActions } from "./-actions/cash-transaction-actions"
import { CashPage } from "./-components/cash-page"
import {
  CASH_TRANSACTIONS_PAGE_SIZE,
  type CashTransactionFilters,
  defaultCashCustomersListInput,
} from "./-data/cash-data"
import { hasRoutePermission } from "./-data/permissions"

const searchDebounceMs = 300

export const Route = createFileRoute("/_authenticated/cash")({
  component: RouteComponent,
  beforeLoad: ({ context }) => {
    if (!hasRoutePermission(context, "finance.read")) throw redirect({ to: "/customers" })
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(
        trpc.cashTransactions.list.queryOptions({
          page: 1,
          pageSize: CASH_TRANSACTIONS_PAGE_SIZE,
          direction: "all",
        }),
      ),
      context.queryClient.ensureQueryData(
        trpc.customers.list.queryOptions({
          ...defaultCashCustomersListInput,
        }),
      ),
    ])
  },
})

function RouteComponent() {
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<CashTransactionFilters>({
    search: "",
    customerId: "",
    currency: "",
    direction: "all",
    dateFrom: "",
    dateTo: "",
  })
  const [customerSearch, setCustomerSearch] = useState("")
  const [createCustomerSearch, setCreateCustomerSearch] = useState("")
  const [editCustomerSearch, setEditCustomerSearch] = useState("")
  const [debouncedFilterSearch] = useDebouncedValue(filters.search, searchDebounceMs)
  const [debouncedCustomerSearch] = useDebouncedValue(customerSearch, searchDebounceMs)
  const [debouncedCreateCustomerSearch] = useDebouncedValue(createCustomerSearch, searchDebounceMs)
  const [debouncedEditCustomerSearch] = useDebouncedValue(editCustomerSearch, searchDebounceMs)
  const customersData = useQuery(
    trpc.customers.list.queryOptions({
      ...defaultCashCustomersListInput,
      search: debouncedCustomerSearch.trim() || undefined,
    }),
  ).data
  const createCustomersData = useQuery(
    trpc.customers.list.queryOptions({
      ...defaultCashCustomersListInput,
      search: debouncedCreateCustomerSearch.trim() || undefined,
    }),
  ).data
  const editCustomersData = useQuery(
    trpc.customers.list.queryOptions({
      ...defaultCashCustomersListInput,
      search: debouncedEditCustomerSearch.trim() || undefined,
    }),
  ).data
  const queryFilter = {
    page,
    pageSize: CASH_TRANSACTIONS_PAGE_SIZE,
    search: debouncedFilterSearch.trim() || undefined,
    customerId: filters.customerId || undefined,
    currency: filters.currency || undefined,
    direction: filters.direction,
    dateFrom: filters.dateFrom || undefined,
    dateTo: filters.dateTo || undefined,
  }
  const cashTransactionsQuery = useQuery(
    trpc.cashTransactions.list.queryOptions(queryFilter, { placeholderData: (previousData) => previousData }),
  )
  const cashActions = useCashTransactionActions({})

  const updateFilters = (nextFilters: Partial<CashTransactionFilters>) => {
    setFilters((current) => ({ ...current, ...nextFilters }))
    setPage(1)
  }

  return (
    <CashPage
      page={page}
      filters={filters}
      customersData={customersData}
      createCustomersData={createCustomersData}
      editCustomersData={editCustomersData}
      result={cashTransactionsQuery.data}
      isFetching={cashTransactionsQuery.isFetching}
      customerSearch={customerSearch}
      createCustomerSearch={createCustomerSearch}
      editCustomerSearch={editCustomerSearch}
      createPending={cashActions.createCashTransaction.isPending}
      updatePending={cashActions.updateCashTransaction.isPending}
      deletePending={cashActions.deleteCashTransaction.isPending}
      onPageChange={setPage}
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
