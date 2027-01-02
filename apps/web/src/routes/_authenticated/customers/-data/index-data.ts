import { z } from "zod/mini"

import { optionalPage } from "@/routes/-data/search"
import { trpc } from "@/utils/trpc"

export const PAGE_SIZE = 10

export const searchSchema = z.object({
  page: optionalPage,
  search: z.optional(z.string()),
})

export function customersListQueryOptions(page: number, search: string) {
  return trpc.customers.list.queryOptions({
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
  })
}
