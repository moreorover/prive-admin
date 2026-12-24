import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useDebounce } from "use-debounce"
import { z } from "zod/mini"

import { optionalPage } from "@/routes/-data/search"
import { trpc } from "@/utils/trpc"

export const orderSearch = z.object({
  page: optionalPage,
  status: z.optional(z.enum(["PENDING", "COMPLETED"])),
  available: z.optional(z.boolean()),
})
export type OrderSearch = z.infer<typeof orderSearch>
export const pageSize = 25
export function orderListOptions({ page = 1, status, available }: OrderSearch) {
  return trpc.hairOrders.list.queryOptions({
    page,
    pageSize,
    status,
    availability: available ? "availableForAssignment" : undefined,
  })
}
export function useOrderCustomers(open: boolean) {
  const [search, setSearch] = useState("")
  const [term] = useDebounce(search, 250)
  const query = useQuery({
    ...trpc.customers.list.queryOptions({ page: 1, pageSize: 100, search: term.trim() || undefined }),
    enabled: open,
  })
  return {
    search,
    setSearch,
    options: query.data?.items ?? [],
    more: (query.data?.totalCount ?? 0) > 100,
    searching: query.isLoading || term !== search,
    error: query.error?.message,
  }
}
