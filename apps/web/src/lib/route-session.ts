import { authClient } from "./auth-client"

type SessionState = ReturnType<typeof authClient.useSession>

// Refresh the same store as useSession so the first subscriber can reuse the
// guard's result. Share only concurrent reads, never a previous navigation.
let pending: Promise<SessionState> | undefined

export function readRouteSession() {
  pending ??= refreshSession().finally(() => {
    pending = undefined
  })
  return pending
}

async function refreshSession(): Promise<SessionState> {
  const store = authClient.$store.atoms.session
  const current: SessionState = store.get()
  await current.refetch()
  const result: SessionState = store.get()
  if (!result.isRefetching) return result

  // A sign-in or sign-out signal can supersede an in-flight request.
  return new Promise((resolve) => {
    const stop = store.listen((next: SessionState) => {
      if (next.isRefetching) return
      stop()
      resolve(next)
    })
  })
}
