import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { bankAccountMonthlyBreakdown } from "./reports"

const database = vi.hoisted(() => ({ bankAccountMonthlyBreakdownRows: vi.fn() }))
vi.mock("@prive-admin-tanstack/db", () => database)

describe("bank account monthly breakdown", () => {
  beforeEach(() => vi.resetAllMocks())

  it("keeps internal movements in the running balance but excludes them from cash-flow totals", async () => {
    database.bankAccountMonthlyBreakdownRows.mockResolvedValue({
      accounts: [
        {
          id: "account-1",
          displayName: "Test account",
          iban: "LT121000011101001000",
          currency: "EUR",
          legalEntity: { name: "Test entity" },
        },
      ],
      openingRows: [{ bankAccountId: "account-1", direction: "C", sum: 500 }],
      rows: [
        { bankAccountId: "account-1", month: 12, direction: "C", isInternal: true, sum: 8000 },
        { bankAccountId: "account-1", month: 12, direction: "D", isInternal: true, sum: 8000 },
        { bankAccountId: "account-1", month: 12, direction: "C", isInternal: false, sum: 1000 },
        { bankAccountId: "account-1", month: 12, direction: "D", isInternal: false, sum: 200 },
      ],
    })

    const [account] = await bankAccountMonthlyBreakdown({ year: 2026 })

    expect(account).toMatchObject({ totalIn: 1000, totalOut: 200, endingBalance: 1300 })
    expect(account?.months[11]).toMatchObject({ month: 12, in: 1000, out: 200, balance: 1300 })
  })
})
