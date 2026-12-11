import {
  createHairAssigned,
  deleteHairAssigned,
  getHairAssigned,
  listHairAssigned,
  updateHairAssigned,
} from "@prive-admin-tanstack/application/services"
import { z } from "zod"

import { toTrpcError } from "../errors"
import { permissionProcedure, router } from "../index"
import { getOffset, pagedResult, pageSchema } from "../pagination"

const hairAssignedListSchema = pageSchema.extend({
  appointmentId: z.string().optional(),
  customerId: z.string().optional(),
  source: z.enum(["appointment", "individual"]).optional(),
  search: z.string().trim().min(1).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})

export const hairAssignedRouter = router({
  list: permissionProcedure("sales.read")
    .input(hairAssignedListSchema)
    .query(async ({ input }) => {
      try {
        const result = await listHairAssigned({
          pageSize: input.pageSize,
          offset: getOffset(input),
          appointmentId: input.appointmentId,
          customerId: input.customerId,
          source: input.source,
          search: input.search,
          from: input.from,
          to: input.to,
        })
        return pagedResult(result.items, input, result.totalCount)
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  get: permissionProcedure("sales.read")
    .input(z.object({ id: z.string().min(1) }))
    .query(async ({ input }) => {
      try {
        return await getHairAssigned(input.id)
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  create: permissionProcedure("sales.create")
    .input(
      z.object({
        hairOrderId: z.string().min(1),
        clientId: z.string().min(1),
        appointmentId: z.string().nullish(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        return await createHairAssigned({
          hairOrderId: input.hairOrderId,
          clientId: input.clientId,
          appointmentId: input.appointmentId ?? null,
          createdById: ctx.session.user.id,
        })
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  update: permissionProcedure("sales.update")
    .input(
      z.object({
        id: z.string().min(1),
        weightInGrams: z.number().int().min(0),
        soldFor: z.number().int().min(0),
        soldAt: z.coerce.date().optional(),
      }),
    )
    .mutation(async ({ input }) => {
      try {
        return await updateHairAssigned({
          id: input.id,
          weightInGrams: input.weightInGrams,
          soldFor: input.soldFor,
          soldAt: input.soldAt,
        })
      } catch (error) {
        throw toTrpcError(error)
      }
    }),

  delete: permissionProcedure("sales.delete")
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ input }) => {
      try {
        return await deleteHairAssigned(input.id)
      } catch (error) {
        throw toTrpcError(error)
      }
    }),
})
