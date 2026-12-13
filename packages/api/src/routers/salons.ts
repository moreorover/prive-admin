import { createSalon, getSalon, listSalons, updateSalon } from "@prive-admin-tanstack/application/services"
import { z } from "zod"

import { toTrpcError } from "../errors"
import { permissionProcedure, router } from "../index"
import { getOffset, pagedResult, pageSchema } from "../pagination"

const salonSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Name is required").max(120),
  address: z.string().max(255).nullish(),
})

export const salonsRouter = router({
  list: permissionProcedure("entities.read")
    .input(pageSchema)
    .query(async ({ input }) => {
      const result = await listSalons({ pageSize: input.pageSize, offset: getOffset(input) })
      return pagedResult(result.items, input, result.totalCount)
    }),

  get: permissionProcedure("entities.read")
    .input(z.object({ id: z.string().min(1) }))
    .query(async ({ input }) => {
      try {
        return await getSalon(input.id)
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  create: permissionProcedure("entities.create")
    .input(salonSchema)
    .mutation(async ({ input }) => {
      return createSalon({ name: input.name, address: input.address })
    }),

  update: permissionProcedure("entities.update")
    .input(salonSchema.required({ id: true }))
    .mutation(async ({ input }) => {
      try {
        return await updateSalon({ id: input.id, name: input.name, address: input.address })
      } catch (error) {
        throw toTrpcError(error)
      }
    }),
})
