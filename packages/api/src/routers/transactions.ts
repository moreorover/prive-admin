import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from "@prive-admin-tanstack/application/services"
import { z } from "zod"

import { toTrpcError } from "../errors"
import { permissionProcedure, router } from "../index"
import { getOffset, pagedResult, pageSchema } from "../pagination"

const currencySchema = z.enum(["GBP", "EUR"])

const transactionFieldsSchema = z.object({
  name: z.string().nullish(),
  notes: z.string().nullish(),
  amount: z.number().int(),
  currency: currencySchema,
})

const transactionListSchema = pageSchema.extend({
  appointmentId: z.string().optional(),
  customerId: z.string().optional(),
  currency: currencySchema.optional(),
})

export const transactionsRouter = router({
  list: permissionProcedure("finance.read")
    .input(transactionListSchema)
    .query(async ({ input }) => {
      const result = await listTransactions({
        pageSize: input.pageSize,
        offset: getOffset(input),
        appointmentId: input.appointmentId,
        customerId: input.customerId,
        currency: input.currency,
      })
      return pagedResult(result.items, input, result.totalCount)
    }),

  create: permissionProcedure("finance.create")
    .input(
      transactionFieldsSchema.extend({
        appointmentId: z.string().min(1),
        customerId: z.string().min(1),
      }),
    )
    .mutation(async ({ input }) => {
      try {
        return await createTransaction({
          appointmentId: input.appointmentId,
          customerId: input.customerId,
          name: input.name ?? null,
          notes: input.notes ?? null,
          amount: input.amount,
          currency: input.currency,
        })
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  update: permissionProcedure("finance.update")
    .input(transactionFieldsSchema.extend({ id: z.string().min(1) }))
    .mutation(async ({ input }) => {
      try {
        return await updateTransaction({
          id: input.id,
          name: input.name ?? null,
          notes: input.notes ?? null,
          amount: input.amount,
          currency: input.currency,
        })
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  delete: permissionProcedure("finance.delete")
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ input }) => {
      try {
        return await deleteTransaction(input.id)
      } catch (error) {
        throw toTrpcError(error)
      }
    }),
})
