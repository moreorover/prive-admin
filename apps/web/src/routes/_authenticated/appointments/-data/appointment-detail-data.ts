import { queryOptions, useQuery } from "@tanstack/react-query"

import { type HairAssignedRow } from "@/components/hair-assigned/row"
import { isCurrency, type Currency } from "@/lib/currency"
import { trpc, trpcClient } from "@/utils/trpc"

import { allPages } from "../../../-data/desk"

export const APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE = 25
export const AVAILABLE_HAIR_ORDERS_PAGE_SIZE = 100
const APPOINTMENT_OPTION_PAGE_SIZE = 100

function transactionPageTotals(rows: { currency: Currency; amount: number }[]) {
  const totals = new Map<Currency, bigint>()
  for (const row of rows) totals.set(row.currency, (totals.get(row.currency) ?? 0n) + BigInt(row.amount))
  return totals
}

export function appointmentDetailQueryOptions(appointmentId: string) {
  return trpc.appointments.get.queryOptions({ id: appointmentId })
}

export function appointmentHairAssignedQueryOptions(appointmentId: string, page: number) {
  return trpc.hairAssigned.list.queryOptions({
    page,
    pageSize: APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE,
    appointmentId,
  })
}

export function appointmentTransactionsQueryOptions(appointmentId: string, page: number) {
  return trpc.transactions.list.queryOptions({
    page,
    pageSize: APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE,
    appointmentId,
  })
}

export function availableHairOrdersListQueryOptions() {
  return queryOptions({
    queryKey: [...trpc.hairOrders.list.queryKey(), "availableForAssignment", "all"],
    queryFn: ({ signal }) =>
      allPages((page) =>
        trpcClient.hairOrders.list.query(
          { availability: "availableForAssignment", page, pageSize: AVAILABLE_HAIR_ORDERS_PAGE_SIZE },
          { signal },
        ),
      ),
  })
}

export function appointmentPersonnelOptionsQueryOptions(search: string, type?: "master" | "assistant") {
  return trpc.personnel.list.queryOptions(
    {
      page: 1,
      pageSize: APPOINTMENT_OPTION_PAGE_SIZE,
      search: search.trim() || undefined,
      activeOnly: true,
      ...(type ? { type } : {}),
    },
    {
      select: (data) => ({
        ...data,
        items: data.items.map((person) => ({ id: person.customerId, name: person.customer.name })),
      }),
    },
  )
}

export function appointmentMasterOptionsQueryOptions(search: string) {
  return appointmentPersonnelOptionsQueryOptions(search, "master")
}

export function useAppointmentDetailData({
  appointmentId,
  hairAssignedPage,
  transactionsPage,
  availableHairOrdersEnabled,
}: {
  appointmentId: string
  hairAssignedPage: number
  transactionsPage: number
  availableHairOrdersEnabled: boolean
}) {
  const appointmentQueryOptions = appointmentDetailQueryOptions(appointmentId)
  const availableHairOrdersQueryOptions = availableHairOrdersListQueryOptions()
  const hairAssignedQueryOptions = appointmentHairAssignedQueryOptions(appointmentId, hairAssignedPage)
  const transactionsQueryOptions = appointmentTransactionsQueryOptions(appointmentId, transactionsPage)

  const { data: appointment } = useQuery(appointmentQueryOptions)
  const {
    data: availableHairOrdersData,
    isError: ordersError,
    isLoading: availableHairOrdersLoading,
  } = useQuery({
    ...availableHairOrdersQueryOptions,
    enabled: availableHairOrdersEnabled,
  })
  const { data: hairAssignedData, isLoading: hairLoading } = useQuery({
    ...hairAssignedQueryOptions,
    throwOnError: true,
  })
  const { data: transactionsData, isLoading: transactionsLoading } = useQuery({
    ...transactionsQueryOptions,
    throwOnError: true,
  })
  const { data: userSettings } = useQuery(trpc.userSettings.get.queryOptions())

  const hairAssigned = (hairAssignedData?.items ?? []) as HairAssignedRow[]
  const hairAssignedTotalCount = hairAssignedData?.totalCount ?? 0
  const hairAssignedTotalPages = Math.max(1, Math.ceil(hairAssignedTotalCount / APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE))
  const showHairAssignedPagination = hairAssignedTotalCount > APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE

  const txRows = transactionsData?.items ?? []
  const transactionsTotalCount = transactionsData?.totalCount ?? 0
  const transactionsTotalPages = Math.max(1, Math.ceil(transactionsTotalCount / APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE))
  const showTransactionsPagination = transactionsTotalCount > APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE
  const totalsByCurrency = transactionPageTotals(txRows)
  const txDefaultCurrency: Currency =
    userSettings && isCurrency(userSettings.preferredCurrency) ? userSettings.preferredCurrency : "EUR"

  return {
    appointment,
    ordersError,
    hairLoading,
    transactionsLoading,
    appointmentQueryOptions,
    availableHairOrders: availableHairOrdersData ?? [],
    availableHairOrdersLoading,
    availableHairOrdersQueryOptions,
    hairAssigned,
    hairAssignedTotalCount,
    hairAssignedTotalPages,
    showHairAssignedPagination,
    txRows,
    transactionsTotalCount,
    transactionsTotalPages,
    showTransactionsPagination,
    totalsByCurrency,
    txDefaultCurrency,
  }
}
