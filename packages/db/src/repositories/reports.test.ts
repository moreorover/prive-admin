import { drizzle } from "drizzle-orm/sqlite-proxy"
import { readFileSync, readdirSync } from "node:fs"
import { DatabaseSync, type SQLOutputValue } from "node:sqlite"
import { URL } from "node:url"
import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import * as schema from "../schema"
import { bankAccountMonthlyBreakdownRows } from "./reports"

vi.mock("../index", () => ({ db: {} }))

describe("bank account reports", () => {
  let sqlite: DatabaseSync
  let database: ReturnType<typeof drizzle<typeof schema>>

  beforeEach(async () => {
    sqlite = new DatabaseSync(":memory:")
    const migrations = new URL("../migrations/", import.meta.url)
    for (const file of readdirSync(migrations)
      .filter((name) => name.endsWith(".sql"))
      .sort()) {
      sqlite.exec(readFileSync(new URL(file, migrations), "utf8"))
    }
    database = drizzle(
      async (sql, params, method) => {
        const statement = sqlite.prepare(sql)
        if (method === "run") {
          statement.run(...params)
          return { rows: [] }
        }
        statement.setReturnArrays(true)
        const rows = statement.all(...params) as unknown as SQLOutputValue[][]
        return { rows: method === "get" ? (rows[0] ?? []) : rows }
      },
      { schema },
    )
    await database.insert(schema.legalEntity).values({
      id: "entity-1",
      name: "Test entity",
      type: "LTD",
      country: "LT",
      defaultCurrency: "EUR",
    })
    await database.insert(schema.bankAccount).values({
      id: "account-1",
      legalEntityId: "entity-1",
      iban: "LT121000011101001000",
      currency: "EUR",
      displayName: "Test account",
      bankName: "Test bank",
    })
  })

  it("returns internal transactions for running-balance calculations", async () => {
    await database
      .insert(schema.bankStatementEntry)
      .values([
        entry("external-credit", 1000, "C", false),
        entry("internal-credit", 8000, "C", true),
        entry("external-debit", 200, "D", false),
        entry("internal-debit", 8000, "D", true),
      ])

    const result = await bankAccountMonthlyBreakdownRows(database as never, { year: 2026 })

    expect(result.rows).toEqual([
      { bankAccountId: "account-1", month: 12, direction: "C", isInternal: false, sum: 1000 },
      { bankAccountId: "account-1", month: 12, direction: "C", isInternal: true, sum: 8000 },
      { bankAccountId: "account-1", month: 12, direction: "D", isInternal: false, sum: 200 },
      { bankAccountId: "account-1", month: 12, direction: "D", isInternal: true, sum: 8000 },
    ])
    expect(result.openingRows).toEqual([])
  })
})

function entry(id: string, amount: number, direction: "C" | "D", isInternal: boolean) {
  return {
    id,
    bankAccountId: "account-1",
    externalRef: id,
    date: "2026-12-07",
    amount,
    currency: "EUR",
    direction,
    counterpartyName: "Test counterparty",
    purpose: "Test purpose",
    transactionType: null,
    status: "PENDING" as const,
    isInternal,
  }
}
