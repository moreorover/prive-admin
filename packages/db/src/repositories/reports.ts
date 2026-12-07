import { and, eq, gte, inArray, lt, sql } from "drizzle-orm"

import { db, type Db } from "../index"
import { bankAccount } from "../schema/bank-account"
import { bankStatementEntry } from "../schema/bank-statement-entry"

function monthFromIsoDate(column: typeof bankStatementEntry.date) {
  return sql<number>`cast(strftime('%m', ${column}) as integer)`
}

export async function bankAccountMonthlyBreakdownRows(
  database: Db = db,
  input: { year: number; legalEntityId?: string },
) {
  const yearStart = `${input.year}-01-01`
  const yearEnd = `${input.year + 1}-01-01`

  const accounts = await database.query.bankAccount.findMany({
    where: input.legalEntityId ? eq(bankAccount.legalEntityId, input.legalEntityId) : undefined,
    with: { legalEntity: true },
    orderBy: (a, { asc }) => [asc(a.displayName)],
  })

  const accountIds = accounts.map((a) => a.id)
  if (accountIds.length === 0) return { accounts, rows: [], openingRows: [] }

  const rows = await database
    .select({
      bankAccountId: bankStatementEntry.bankAccountId,
      month: monthFromIsoDate(bankStatementEntry.date),
      direction: bankStatementEntry.direction,
      isInternal: bankStatementEntry.isInternal,
      sum: sql<number>`coalesce(sum(${bankStatementEntry.amount}), 0)`,
    })
    .from(bankStatementEntry)
    .where(
      and(
        gte(bankStatementEntry.date, yearStart),
        lt(bankStatementEntry.date, yearEnd),
        inArray(bankStatementEntry.bankAccountId, accountIds),
      ),
    )
    .groupBy(
      bankStatementEntry.bankAccountId,
      monthFromIsoDate(bankStatementEntry.date),
      bankStatementEntry.direction,
      bankStatementEntry.isInternal,
    )

  const openingRows = await database
    .select({
      bankAccountId: bankStatementEntry.bankAccountId,
      direction: bankStatementEntry.direction,
      sum: sql<number>`coalesce(sum(${bankStatementEntry.amount}), 0)`,
    })
    .from(bankStatementEntry)
    .where(and(lt(bankStatementEntry.date, yearStart), inArray(bankStatementEntry.bankAccountId, accountIds)))
    .groupBy(bankStatementEntry.bankAccountId, bankStatementEntry.direction)

  return { accounts, rows, openingRows }
}
