import { permissionsForUser } from "@prive-admin-tanstack/application/services/authorization"

import { protectedProcedure, publicProcedure, router } from "../index"

export const sessionRouter = router({
  current: publicProcedure.query(({ ctx }) => ctx.session),
  permissions: protectedProcedure.query(({ ctx }) => {
    const user = ctx.session.user as { id: string; role?: string | null }
    return permissionsForUser(undefined, user.id, user.role)
  }),
})
