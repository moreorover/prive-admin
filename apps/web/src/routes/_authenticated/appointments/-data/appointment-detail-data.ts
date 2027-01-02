import { queryOptions, useQuery } from "@tanstack/react-query"

import { type HairAssignedRow } from "@/components/hair-assigned/row"
import { isCurrency, type Currency } from "@/lib/currency"
import { trpc, trpcClient } from "@/utils/trpc"

import { allPages } from "../../../-data/desk"

const APPOINTMENT_BATCH_SIZE = 100
export const AVAILABLE_HAIR_ORDERS_PAGE_SIZE = 100
const APPOINTMENT_OPTION_PAGE_SIZE = 100

function transactionTotals(rows: { currency: Currency; amount: number }[]) {
  const totals = new Map<Currency, bigint>()
  for (const row of rows) totals.set(row.currency, (totals.get(row.currency) ?? 0n) + BigInt(row.amount))
  return totals
}

export function appointmentDetailQueryOptions(appointmentId: string) {
  return trpc.appointments.get.queryOptions({ id: appointmentId })
}

export function appointmentHairAssignedQueryOptions(appointmentId: string) {
  return queryOptions({
    queryKey: [...trpc.hairAssigned.list.queryKey(), "appointment", appointmentId],
    queryFn: ({ signal }) =>
      allPages((page) =>
        trpcClient.hairAssigned.list.query({ appointmentId, page, pageSize: APPOINTMENT_BATCH_SIZE }, { signal }),
      ),
  })
}

export function appointmentTransactionsQueryOptions(appointmentId: string) {
  return queryOptions({
    queryKey: [...trpc.transactions.list.queryKey(), "appointment", appointmentId],
    queryFn: ({ signal }) =>
      allPages((page) =>
        trpcClient.transactions.list.query({ appointmentId, page, pageSize: APPOINTMENT_BATCH_SIZE }, { signal }),
      ),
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
  availableHairOrdersEnabled,
}: {
  appointmentId: string
  availableHairOrdersEnabled: boolean
}) {
  const appointmentQueryOptions = appointmentDetailQueryOptions(appointmentId)
  const availableHairOrdersQueryOptions = availableHairOrdersListQueryOptions()
  const hairAssignedQueryOptions = appointmentHairAssignedQueryOptions(appointmentId)
  const transactionsQueryOptions = appointmentTransactionsQueryOptions(appointmentId)

  const appointmentQuery = useQuery(appointmentQueryOptions)
  const appointment = appointmentQuery.data
  const {
    data: availableHairOrdersData,
    isError: ordersError,
    isLoading: availableHairOrdersLoading,
  } = useQuery({
    ...availableHairOrdersQueryOptions,
    enabled: availableHairOrdersEnabled,
  })
  const hairAssignedQuery = useQuery(hairAssignedQueryOptions)
  const { data: hairAssignedData, isLoading: hairLoading } = hairAssignedQuery
  const transactionsQuery = useQuery(transactionsQueryOptions)
  const { data: transactionsData, isLoading: transactionsLoading } = transactionsQuery
  const settingsQuery = useQuery(trpc.userSettings.get.queryOptions())
  const userSettings = settingsQuery.data

  const hairAssigned = (hairAssignedData ?? []) as HairAssignedRow[]

  const txRows = transactionsData ?? []
  const totalsByCurrency = transactionTotals(txRows)
  const txDefaultCurrency: Currency =
    userSettings && isCurrency(userSettings.preferredCurrency) ? userSettings.preferredCurrency : "EUR"

  return {
    pageQueries: [appointmentQuery, hairAssignedQuery, transactionsQuery, settingsQuery],
    appointment,
    ordersError,
    hairLoading,
    transactionsLoading,
    appointmentQueryOptions,
    availableHairOrders: availableHairOrdersData ?? [],
    availableHairOrdersLoading,
    availableHairOrdersQueryOptions,
    hairAssigned,
    txRows,
    totalsByCurrency,
    txDefaultCurrency,
  }
}
