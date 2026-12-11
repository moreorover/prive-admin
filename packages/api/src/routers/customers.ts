import {
  createCustomer,
  getCustomer,
  getCustomerSummary,
  listCustomerAppointments,
  listCustomerHairAssigned,
  listCustomerNotes,
  listCustomers,
  updateCustomer,
} from "@prive-admin-tanstack/application/services"
import { hasUserPermission } from "@prive-admin-tanstack/application/services/authorization"
import { z } from "zod"

import { toTrpcError } from "../errors"
import { permissionProcedure, router } from "../index"
import { getOffset, pagedResult, pageSchema, searchSchema } from "../pagination"

const customerInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(5, "Name must be at least 5 characters long").max(50, "Name cannot exceed 50 characters"),
  phoneNumber: z
    .string()
    .min(10, "Phone number must be at least 10 characters long")
    .max(15, "Phone number must be at most 15 characters long")
    .regex(/^\+\d+$/, "Phone number must start with '+' and contain only digits after it")
    .nullish(),
})

const customerListSchema = pageSchema.extend({ search: searchSchema })
const customerScopedListSchema = pageSchema.extend({ customerId: z.string().min(1), search: searchSchema })

export const customersRouter = router({
  list: permissionProcedure("customers.read")
    .input(customerListSchema)
    .query(async ({ input }) => {
      const { items, totalCount } = await listCustomers({
        pageSize: input.pageSize,
        offset: getOffset(input),
        search: input.search,
      })
      return pagedResult(items, input, totalCount)
    }),

  get: permissionProcedure("customers.read")
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      try {
        return await getCustomer(input.id)
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  create: permissionProcedure("customers.create")
    .input(customerInputSchema)
    .mutation(async ({ input }) => {
      return await createCustomer({ name: input.name, phoneNumber: input.phoneNumber })
    }),

  update: permissionProcedure("customers.update")
    .input(customerInputSchema.required({ id: true }))
    .mutation(async ({ input }) => {
      try {
        return await updateCustomer({ id: input.id, name: input.name, phoneNumber: input.phoneNumber })
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  summary: permissionProcedure("customers.read")
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const summary = await getCustomerSummary(input.id)
        const user = ctx.session.user as { id: string; role?: string | null }
        const [canReadFinance, canReadSales] = await Promise.all([
          hasUserPermission(undefined, { userId: user.id, role: user.role, permission: "finance.read" }),
          hasUserPermission(undefined, { userId: user.id, role: user.role, permission: "sales.read" }),
        ])
        return {
          ...summary,
          transactionSumsMinor: canReadFinance ? summary.transactionSumsMinor : null,
          hairAssignedProfitSum: canReadSales ? summary.hairAssignedProfitSum : null,
          hairAssignedSoldForSum: canReadSales ? summary.hairAssignedSoldForSum : null,
          hairAssignedWeightInGramsSum: canReadSales ? summary.hairAssignedWeightInGramsSum : null,
        }
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  appointments: router({
    list: permissionProcedure("appointments.read")
      .input(customerScopedListSchema)
      .query(async ({ input }) => {
        const result = await listCustomerAppointments({
          customerId: input.customerId,
          pageSize: input.pageSize,
          offset: getOffset(input),
          search: input.search,
        })
        return pagedResult(result.items, input, result.totalCount)
      }),
  }),

  notes: router({
    list: permissionProcedure("notes.read")
      .input(customerScopedListSchema)
      .query(async ({ input }) => {
        const result = await listCustomerNotes({
          customerId: input.customerId,
          pageSize: input.pageSize,
          offset: getOffset(input),
          search: input.search,
        })
        return pagedResult(result.items, input, result.totalCount)
      }),
  }),

  hairAssigned: router({
    list: permissionProcedure("sales.read")
      .input(customerScopedListSchema)
      .query(async ({ input }) => {
        try {
          const result = await listCustomerHairAssigned({
            customerId: input.customerId,
            pageSize: input.pageSize,
            offset: getOffset(input),
            search: input.search,
          })
          return pagedResult(result.items, input, result.totalCount)
        } catch (error) {
          throw toTrpcError(error)
        }
      }),
  }),
})
