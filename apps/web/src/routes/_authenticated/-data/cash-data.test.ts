import { it, expect } from "vite-plus/test"

import { cashSearch, cashListInput } from "./cash-data"

it("loads the same cash transaction page and filters when returning from a customer", () => {
  const filters = {
    customerId: "cash-client",
    currency: "EUR",
    direction: "paid",
    dateFrom: "2026-03-01",
    dateTo: "2026-03-31",
  }
  const search = cashSearch.parse({ ...filters, page: "2", search: "  deposit " })
  expect(cashListInput(search)).toEqual({ ...filters, page: 2, pageSize: 25, search: "deposit" })
  expect(cashListInput({})).toMatchObject({ page: 1, pageSize: 25, direction: "all" })
})
