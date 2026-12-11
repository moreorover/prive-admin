import {
  hairAssignedStats,
  hairAssignedThroughSaleStats,
  transactionStats,
} from "@prive-admin-tanstack/application/services"
import { z } from "zod"

import { permissionProcedure, router } from "../index"

const yearSchema = z.object({
  year: z.number().int().min(2000).max(3000),
})

const scopedYearSchema = yearSchema.extend({
  legalEntityId: z.string().optional(),
})

export const dashboardRouter = router({
  transactionStats: permissionProcedure("finance.read")
    .input(scopedYearSchema)
    .query(async ({ input }) => {
      return await transactionStats({ year: input.year, legalEntityId: input.legalEntityId })
    }),

  hairAssignedStats: permissionProcedure("finance.read")
    .input(yearSchema)
    .query(async ({ input }) => {
      return await hairAssignedStats({ year: input.year })
    }),

  hairAssignedThroughSaleStats: permissionProcedure("finance.read")
    .input(yearSchema)
    .query(async ({ input }) => {
      return await hairAssignedThroughSaleStats({ year: input.year })
    }),
})
