import type { AppRouter } from "@prive-admin-tanstack/api/routers"
import type { inferRouterOutputs } from "@trpc/server"

import { queryOptions, type QueryClient } from "@tanstack/react-query"
import { z } from "zod/mini"

import { allPages } from "@/routes/-data/desk"
import { boundedPage } from "@/routes/-data/search"
import { trpc } from "@/utils/trpc"

const optionalFilter = z.optional(z.string().check(z.trim(), z.minLength(1)))

export const bankTransactionsSearchSchema = z.object({
  entityId: optionalFilter,
  bankAccountId: optionalFilter,
  bankAccountIds: z.optional(z.array(z.string().check(z.trim(), z.minLength(1)))),
  from: z.optional(z.iso.date()),
  to: z.optional(z.iso.date()),
  q: z.optional(z.string().check(z.maxLength(120))),
  ignored: z.optional(z.boolean()),
  internal: z.optional(z.enum(["internal", "external"])),
  page: boundedPage,
})

export type BankTransactionsSearch = z.infer<typeof bankTransactionsSearchSchema>
export type BankTransactionsFilters = Partial<Omit<BankTransactionsSearch, "page">>
export type BankTransactionsResult = inferRouterOutputs<AppRouter>["bankStatementEntries"]["list"]
export type BankTransactionsAccount = { id: string; legalEntityId: string; displayName: string; iban: string }
export type BankTransactionsOptions = {
  entities: { id: string; name: string }[]
  accounts: BankTransactionsAccount[]
}

export function bankTransactionsQueryOptions(search: BankTransactionsSearch) {
  return trpc.bankStatementEntries.list.queryOptions({
    page: search.page,
    legalEntityId: search.entityId,
    bankAccountId: search.bankAccountId,
    bankAccountIds: search.bankAccountIds,
    status: search.ignored ? "IGNORED" : "PENDING",
    isInternal: search.internal === "internal" ? true : search.internal === "external" ? false : undefined,
    from: search.from,
    to: search.to,
    query: search.q?.trim() || undefined,
  })
}

export function normalizeBankTransactionsPage(
  search: BankTransactionsSearch,
  result: Pick<BankTransactionsResult, "totalCount" | "pageSize">,
): BankTransactionsSearch {
  const lastPage = Math.max(1, Math.ceil(result.totalCount / result.pageSize))
  return search.page > lastPage ? { ...search, page: lastPage } : search
}

export function normalizeBankTransactionsAccount(
  search: BankTransactionsSearch,
  accounts: BankTransactionsAccount[],
): BankTransactionsSearch {
  if (
    search.entityId &&
    search.bankAccountId &&
    !accounts.some((account) => account.id === search.bankAccountId && account.legalEntityId === search.entityId)
  ) {
    return { ...search, bankAccountId: undefined, page: 1 }
  }
  return search
}

export function updateBankTransactionsFilters(
  search: BankTransactionsSearch,
  filters: BankTransactionsFilters,
  accounts: BankTransactionsAccount[],
): BankTransactionsSearch {
  return normalizeBankTransactionsAccount({ ...search, ...filters, page: 1 }, accounts)
}

export function bankTransactionsOptionsQueryOptions(queryClient: QueryClient) {
  return queryOptions({
    queryKey: ["bank-transactions", "filter-options"],
    queryFn: async (): Promise<BankTransactionsOptions> => {
      const entities = await allPages((page) =>
        queryClient.fetchQuery(
          trpc.legalEntities.list.queryOptions({ page, pageSize: 100, includeBankAccounts: true }),
        ),
      )
      return {
        entities: entities.map(({ id, name }) => ({ id, name })),
        accounts: entities.flatMap((entity) => entity.bankAccounts ?? []),
      }
    },
  })
}
