import { queryOptions } from "@tanstack/react-query"
import { z } from "zod/mini"

import { optionalPage } from "@/routes/-data/search"
import { trpc, trpcClient } from "@/utils/trpc"

import { allPages } from "../../../../-data/desk"

export const MATCH_CANDIDATES_PAGE_SIZE = 10

export const searchSchema = z.object({
  page: optionalPage,
})

export function documentQueryOptions(documentId: string) {
  return trpc.bankStatementAttachments.get.queryOptions({ id: documentId })
}

export function matchCandidatesQueryOptions(userId: string) {
  return queryOptions({
    queryKey: [...trpc.bankStatementEntries.list.queryKey(), "match", userId],
    queryFn: ({ signal }) =>
      allPages((page) =>
        trpcClient.bankStatementEntries.list.query({ status: "PENDING", page, pageSize: 100 }, { signal }),
      ),
    staleTime: 15000,
  })
}
