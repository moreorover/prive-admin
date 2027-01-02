import { z } from "zod/mini"

import { CURRENCIES, type Currency } from "@/lib/currency"
import { optionalPage } from "@/routes/-data/search"

export const CASH_TRANSACTIONS_PAGE_SIZE = 25
export const defaultCashCustomersListInput = { page: 1, pageSize: 100, search: undefined as string | undefined }

export type CashTransactionDirection = "all" | "received" | "paid"
export type CashTransactionCurrencyFilter = Currency | ""
export type CashTransactionFilters = {
  search: string
  customerId: string
  currency: CashTransactionCurrencyFilter
  direction: CashTransactionDirection
  dateFrom: string
  dateTo: string
}

export const cashSearch = z.object({
  page: optionalPage,
  search: z.optional(z.string()),
  customerId: z.optional(z.string()),
  currency: z.optional(z.enum(CURRENCIES)),
  direction: z.optional(z.enum(["all", "received", "paid"])),
  dateFrom: z.optional(z.iso.date()),
  dateTo: z.optional(z.iso.date()),
})

export function cashListInput(search: z.infer<typeof cashSearch>) {
  return {
    page: search.page ?? 1,
    pageSize: CASH_TRANSACTIONS_PAGE_SIZE,
    search: search.search?.trim() || undefined,
    customerId: search.customerId || undefined,
    currency: search.currency,
    direction: search.direction ?? "all",
    dateFrom: search.dateFrom,
    dateTo: search.dateTo,
  }
}
