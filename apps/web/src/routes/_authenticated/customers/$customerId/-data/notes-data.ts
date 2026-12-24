import { z } from "zod/mini"

import { optionalPage } from "@/routes/-data/search"
import { trpc } from "@/utils/trpc"

export const PAGE_SIZE = 25

export const searchSchema = z.object({
  page: optionalPage,
  search: z.optional(z.string()),
})

export function notesQueryOptions(customerId: string, page: number, search: string) {
  return trpc.customers.notes.list.queryOptions({
    customerId,
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
  })
}
