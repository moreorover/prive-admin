// @vitest-environment happy-dom
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { it, expect, vi } from "vite-plus/test"

import { authClient } from "./auth-client"
import { readRouteSession } from "./route-session"

const getSession = vi.hoisted(() => {
  const request = vi.fn<typeof fetch>()
  vi.stubGlobal("fetch", request)
  return request
})
vi.mock("@/utils/server-url", () => ({ serverUrl: "http://localhost:3011" }))

function Account() {
  const { data } = authClient.useSession()
  return <span>{data?.user.name ?? "Guest"}</span>
}

it("shares the guard request with live subscribers and rechecks on navigation", async () => {
  getSession
    .mockImplementationOnce(async () => Response.json({ user: { id: "u", name: "Signed in" }, session: { id: "s" } }))
    .mockImplementation(async () => Response.json(null))
  const host = document.createElement("div")
  const root = createRoot(host)
  try {
    const [first, second] = await Promise.all([readRouteSession(), readRouteSession()])
    expect(first.data?.user.name).toBe("Signed in")
    expect(second).toBe(first)
    flushSync(() =>
      root.render(
        <>
          <Account />
          <Account />
        </>,
      ),
    )
    expect(host.textContent).toBe("Signed inSigned in")
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(getSession).toHaveBeenCalledTimes(1)
    expect((await readRouteSession()).data).toBeNull()
    await vi.waitFor(() => expect(host.textContent).toBe("GuestGuest"))
    expect(getSession).toHaveBeenCalledTimes(2)
  } finally {
    root.unmount()
    vi.unstubAllGlobals()
  }
})
