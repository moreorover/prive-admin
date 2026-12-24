import { useQuery } from "@tanstack/react-query"

import { trpc } from "@/utils/trpc"

import { availableHairOrdersListQueryOptions } from "../../appointments/-data/appointment-detail-data"

export function hairOrderDetailQueryOptions(hairOrderId: string) {
  return trpc.hairOrders.get.queryOptions({ id: hairOrderId })
}

export function useHairOrderDetailData(hairOrderId: string, availableHairOrdersEnabled: boolean) {
  const hairOrderQueryOptions = hairOrderDetailQueryOptions(hairOrderId)
  const availableHairOrdersQueryOptions = availableHairOrdersListQueryOptions()
  const { data: hairOrder } = useQuery(hairOrderQueryOptions)
  const {
    data: availableHairOrdersData,
    isError: ordersError,
    isLoading: availableHairOrdersLoading,
  } = useQuery({
    ...availableHairOrdersQueryOptions,
    enabled: availableHairOrdersEnabled,
  })
  const assignedClientSummaryKeys = Array.from(
    new Set([
      ...(hairOrder?.hairAssigned ?? []).map((ha) => ha.client.id),
      ...(hairOrder?.customer.id ? [hairOrder.customer.id] : []),
    ]),
  ).map((id) => ({ queryKey: trpc.customers.summary.queryOptions({ id }).queryKey }))

  return {
    hairOrder,
    hairOrderQueryOptions,
    ordersError,
    availableHairOrders: availableHairOrdersData ?? [],
    availableHairOrdersLoading,
    availableHairOrdersQueryOptions,
    assignedClientSummaryKeys,
  }
}
