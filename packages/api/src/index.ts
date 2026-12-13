import { TRPCError, initTRPC } from "@trpc/server"

import type { Context } from "./context"
import type { Permission } from "./permissions"

import { canUsePermissionAsync } from "./server-authorization"

export const t = initTRPC.context<Context>().create()

export const router = t.router

export const publicProcedure = t.procedure

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
    })
  }

  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
    },
  })
})

export const ownerProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (!(await canUsePermissionAsync(ctx.session.user, "users.manage"))) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Administrator access required" })
  }
  return next()
})

export function permissionProcedure(permission: Permission) {
  return protectedProcedure.use(async ({ ctx, next }) => {
    if (!(await canUsePermissionAsync(ctx.session.user, permission))) {
      throw new TRPCError({ code: "FORBIDDEN", message: `Missing permission: ${permission}` })
    }
    return next()
  })
}
