import { expect, it, vi } from "vite-plus/test"

import { profileQueries, SessionNotFreshError } from "./profile-data"

const listSessions = vi.hoisted(() => vi.fn<() => Promise<{ error: { code: string; message: string } }>>())
vi.mock("@/lib/auth-client", () => ({ authClient: { listSessions } }))
vi.mock("@/utils/trpc", () => ({ trpc: { userSettings: { get: { queryOptions: () => ({}) } } } }))

it("stops automatic retries for stale credentials but allows recovery from temporary session errors", async () => {
  const { sessions } = profileQueries("user")
  const { retry, queryFn } = sessions
  if (typeof retry !== "function" || typeof queryFn !== "function") throw new Error("Missing session options")
  listSessions.mockResolvedValueOnce({ error: { code: "SESSION_NOT_FRESH", message: "Sign in again" } })
  await expect(queryFn({} as never)).rejects.toBeInstanceOf(SessionNotFreshError)
  expect(retry(0, new SessionNotFreshError())).toBe(false)
  expect(retry(0, new Error("Temporary outage"))).toBe(true)
  expect(retry(3, new Error("Temporary outage"))).toBe(false)
})
