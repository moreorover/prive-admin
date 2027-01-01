import { createId } from "@paralleldrive/cuid2"
import { and, count, desc, eq, inArray, sql } from "drizzle-orm"

import { db, type Db } from "../index"
import { appointment } from "../schema/appointment"
import { customer } from "../schema/customer"
import { transaction, type TransactionCurrency } from "../schema/transaction"

export async function listTransactions(
  database: Db = db,
  filter: {
    pageSize: number
    offset: number
    appointmentId?: string
    customerId?: string
    currency?: TransactionCurrency
  },
) {
  const clauses = []
  if (filter.appointmentId) clauses.push(eq(transaction.appointmentId, filter.appointmentId))
  if (filter.customerId) clauses.push(eq(transaction.customerId, filter.customerId))
  if (filter.currency) clauses.push(eq(transaction.currency, filter.currency))
  const where = clauses.length > 0 ? and(...clauses) : undefined

  const items = await database
    .select({
      id: transaction.id,
      name: transaction.name,
      notes: transaction.notes,
      amount: transaction.amount,
      currency: transaction.currency,
      createdAt: transaction.createdAt,
      customerId: transaction.customerId,
      appointmentId: transaction.appointmentId,
      customer: { id: customer.id, name: customer.name },
      appointment: { id: appointment.id, name: appointment.name },
    })
    .from(transaction)
    .leftJoin(customer, eq(transaction.customerId, customer.id))
    .leftJoin(appointment, eq(transaction.appointmentId, appointment.id))
    .where(where)
    .orderBy(desc(transaction.createdAt), desc(transaction.id))
    .limit(filter.pageSize)
    .offset(filter.offset)

  const [countRow] = await database.select({ totalCount: count() }).from(transaction).where(where)
  return { items, totalCount: countRow?.totalCount ?? 0 }
}

export async function createTransaction(
  database: Db = db,
  input: {
    appointmentId: string
    customerId: string
    name?: string | null
    notes?: string | null
    amount: number
    currency: TransactionCurrency
  },
) {
  // Check membership in the insert itself in case a removal raced the service read.
  const [row] = await database
    .insert(transaction)
    .select(sql`
    SELECT ${createId()}, ${input.name ?? null}, ${input.notes ?? null}, ${input.amount}, ${input.currency},
           ${Date.now()}, ${input.customerId}, NULL, a.id
    FROM appointment a WHERE a.id = ${input.appointmentId}
      AND (${input.customerId} IN (a.client_id, a.master_id) OR EXISTS (
        SELECT 1 FROM appointment_personnel p WHERE p.appointment_id = a.id
          AND p.personnel_id = ${input.customerId} AND p.removed_at IS NULL
      ))
  `)
    .returning()
  return row
}

export async function updateTransaction(
  database: Db = db,
  input: {
    id: string
    name?: string | null
    notes?: string | null
    amount: number
    currency: TransactionCurrency
  },
) {
  const [row] = await database
    .update(transaction)
    .set({
      name: input.name ?? null,
      notes: input.notes ?? null,
      amount: input.amount,
      currency: input.currency,
    })
    .where(and(eq(transaction.id, input.id), inArray(transaction.currency, ["EUR", "GBP"])))
    .returning()
  return row
}

export async function deleteTransaction(database: Db = db, id: string) {
  const [row] = await database.delete(transaction).where(eq(transaction.id, id)).returning()
  return row
}

export async function getTransaction(database: Db = db, id: string) {
  return database.query.transaction.findFirst({ where: eq(transaction.id, id) })
}
