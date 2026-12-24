import { queryOptions } from "@tanstack/react-query"

import { authClient } from "@/lib/auth-client"
import { trpc } from "@/utils/trpc"

export const sessionsQueryKey = ["auth", "sessions"] as const
export const passkeysQueryKey = ["auth", "passkeys"] as const

export function profileQueries(userId: string) {
  return {
    sessions: queryOptions({
      queryKey: [...sessionsQueryKey, userId],
      queryFn: async () => {
        const result = await authClient.listSessions()
        if (result.error) throw new Error(result.error.message)
        return result.data
      },
    }),
    passkeys: queryOptions({
      queryKey: [...passkeysQueryKey, userId],
      queryFn: async () => {
        const result = await authClient.passkey.listUserPasskeys()
        if (result.error) throw new Error(result.error.message)
        return result.data
      },
    }),
    settings: trpc.userSettings.get.queryOptions(),
  }
}
