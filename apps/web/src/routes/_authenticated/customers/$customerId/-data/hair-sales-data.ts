import { useQuery } from "@tanstack/react-query"
import { z } from "zod"

import { type HairAssignedRow } from "@/components/hair-assigned/row"
import { trpc } from "@/utils/trpc"

import { availableHairOrdersListQueryOptions } from "../../../appointments/-data/appointment-detail-data"

export const HAIR_SALES_PAGE_SIZE = 25

export const searchSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  search: z.string().optional(),
})

export function hairSalesQueryOptions(customerId: string, page: number, search: string) {
  return trpc.customers.hairAssigned.list.queryOptions({
    customerId,
    page,
    pageSize: HAIR_SALES_PAGE_SIZE,
    search: search.trim() || undefined,
  })
}

export function useHairSalesData({
  customerId,
  page,
  search,
  availableHairOrdersEnabled,
}: {
  customerId: string
  page: number
  search: string
  availableHairOrdersEnabled: boolean
}) {
  const queryOptions = hairSalesQueryOptions(customerId, page, search)
  const availableHairOrdersQueryOptions = availableHairOrdersListQueryOptions()
  const { data } = useQuery(queryOptions)
  const {
    data: availableHairOrdersData,
    isError: ordersError,
    isLoading: availableHairOrdersLoading,
  } = useQuery({
    ...availableHairOrdersQueryOptions,
    enabled: availableHairOrdersEnabled,
  })
  const hairAssigned = (data?.items ?? []) as HairAssignedRow[]
  const totalCount = data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / HAIR_SALES_PAGE_SIZE))
  const clampedPage = Math.min(page, totalPages)

  return {
    ordersError,
    availableHairOrders: availableHairOrdersData ?? [],
    availableHairOrdersLoading,
    availableHairOrdersQueryOptions,
    hairAssigned,
    totalCount,
    totalPages,
    clampedPage,
    hasItemsOnCurrentPage: hairAssigned.length > 0,
  }
}
