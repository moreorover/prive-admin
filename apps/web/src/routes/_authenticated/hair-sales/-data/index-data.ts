import { z } from "zod/mini"

import { optionalPage, optionalMonth } from "@/routes/-data/search"
import { trpc } from "@/utils/trpc"

export const PAGE_SIZE = 25

const sourceSchema = z.enum(["all", "appointment", "individual"])

export const searchSchema = z.object({
  page: optionalPage,
  search: z.optional(z.string()),
  source: z.optional(sourceSchema),
  month: optionalMonth,
})

export type HairSalesSource = z.infer<typeof sourceSchema>

function monthRange(month: string | undefined) {
  if (!month) return {}
  const [year, monthNumber] = month.split("-").map(Number)
  const from = new Date(Date.UTC(year, monthNumber - 1, 1))
  const to = new Date(Date.UTC(year, monthNumber, 1))
  return { from, to }
}

export function hairSalesQueryOptions(input: {
  page: number
  search: string
  source: HairSalesSource
  month?: string
}) {
  const range = monthRange(input.month)
  return trpc.hairAssigned.list.queryOptions({
    page: input.page,
    pageSize: PAGE_SIZE,
    search: input.search.trim().replace(/^#(?=\d+$)/, "") || undefined,
    source: input.source === "all" ? undefined : input.source,
    ...range,
  })
}
