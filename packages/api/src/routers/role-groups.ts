import {
  assignRoleGroup,
  createRoleGroup,
  getRoleGroups,
  getUserRoleGroups,
  permissionDefinitions,
  permissions,
  unassignRoleGroup,
  updateRoleGroup,
} from "@prive-admin-tanstack/application/services"
import { z } from "zod"

import { ownerProcedure, router } from "../index"

const permissionSchema = z.enum(permissions)
export const roleGroupsRouter = router({
  permissions: ownerProcedure.query(() => permissionDefinitions),
  list: ownerProcedure.query(() => getRoleGroups()),
  user: ownerProcedure
    .input(z.object({ userId: z.string().min(1) }))
    .query(({ input }) => getUserRoleGroups(input.userId)),
  create: ownerProcedure
    .input(
      z.object({
        key: z
          .string()
          .trim()
          .min(1)
          .max(64)
          .regex(/^[a-z0-9-]+$/),
        name: z.string().trim().min(1).max(100),
        description: z.string().trim().max(500).nullish(),
        permissions: z.array(permissionSchema),
      }),
    )
    .mutation(({ input }) => createRoleGroup(input)),
  update: ownerProcedure
    .input(
      z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1).max(100),
        description: z.string().trim().max(500).nullish(),
        permissions: z.array(permissionSchema),
      }),
    )
    .mutation(({ input }) => updateRoleGroup(input)),
  assign: ownerProcedure
    .input(z.object({ userId: z.string().min(1), roleGroupId: z.string().min(1) }))
    .mutation(({ ctx, input }) => assignRoleGroup({ ...input, assignedById: ctx.session.user.id })),
  unassign: ownerProcedure
    .input(z.object({ userId: z.string().min(1), roleGroupId: z.string().min(1) }))
    .mutation(({ input }) => unassignRoleGroup(input)),
})
