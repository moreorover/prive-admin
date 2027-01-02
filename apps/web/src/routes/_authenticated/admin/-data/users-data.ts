import { queryOptions } from "@tanstack/react-query"
import { z } from "zod/mini"

import { authClient } from "@/lib/auth-client"

export type AdminSession = {
  id: string
  token: string
  createdAt: Date | string
  updatedAt: Date | string
  expiresAt: Date | string
  ipAddress?: string | null
  userAgent?: string | null
}

export const adminUsersSearchSchema = z.object({
  page: z.catch(z.int().check(z.gte(1)), 1),
  search: z.catch(z.string(), ""),
})

export const ADMIN_USERS_PAGE_SIZE = 10

export function adminUsersQueryOptions(page: number, search: string) {
  return queryOptions({
    queryKey: ["admin", "users", { page, search }],
    queryFn: async () => {
      const result = await authClient.admin.listUsers({
        query: {
          limit: ADMIN_USERS_PAGE_SIZE,
          offset: (page - 1) * ADMIN_USERS_PAGE_SIZE,
          searchValue: search || undefined,
          searchField: "name",
          searchOperator: "contains",
          sortBy: "name",
          sortDirection: "asc",
        },
      })

      if (result.error) throw new Error(result.error.message || "Unable to load users")
      return result.data
    },
  })
}

export function adminUserSessionsQueryOptions(userId: string | null) {
  return queryOptions({
    queryKey: ["admin", "sessions", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return { sessions: [] as AdminSession[] }
      const result = await authClient.admin.listUserSessions({ userId })
      if (result.error) throw new Error(result.error.message || "Unable to load user sessions")
      return result.data
    },
  })
}
