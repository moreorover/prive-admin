// @vitest-environment happy-dom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  Link,
} from "@tanstack/react-router"
import { createAgent } from "@ui-sdk/react/agent"
import { Button } from "@ui-sdk/react/button"
import { createRoot } from "react-dom/client"
import { it, expect, vi } from "vite-plus/test"

import { clickableRow } from "./clickable-row"
import { installReturnHighlight } from "./return-highlight"
import { withReturnNavigation, returnTarget } from "./return-navigation"

it("highlights the exact source on nested returns, including a calendar button and repeated links", async () => {
  const history = withReturnNavigation(createMemoryHistory({ initialEntries: ["/calendar"] }))
  const rootRoute = createRootRoute()
  const calendar = createRoute({
    getParentRoute: () => rootRoute,
    path: "/calendar",
    component: () => (
      <main>
        <Button data-return-row="visit" onClick={() => history.push("/appointments/one")}>
          Open visit
        </Button>
      </main>
    ),
  })
  const appointment = createRoute({
    getParentRoute: () => rootRoute,
    path: "/appointments/$appointmentId",
    component: () => (
      <main>
        {["first", "second"].map((id) => (
          <div key={id} {...clickableRow} data-return-row={id}>
            <span>Details</span>
            <Link data-row-action="" to="/customers/$customerId/appointments" params={{ customerId: "one" }}>
              {id}
            </Link>
            <Link to="/customers/$customerId/appointments" params={{ customerId: "two" }}>
              Related
            </Link>
          </div>
        ))}
      </main>
    ),
  })
  const profile = createRoute({
    getParentRoute: () => rootRoute,
    path: "/customers/$customerId/appointments",
    component: () => <main>Customer</main>,
  })
  const router = createRouter({ history, routeTree: rootRoute.addChildren([calendar, appointment, profile]) })
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  const uninstall = installReturnHighlight(router)
  const highlighted = () =>
    Array.from(host.querySelectorAll<HTMLElement>("[data-return-highlight]"), (row) => row.dataset.returnRow)
  try {
    await router.load()
    root.render(<RouterProvider router={router} />)
    await vi.waitFor(() => expect(host.querySelector("button")).toBeTruthy())
    const agent = createAgent()
    expect((await agent.act({ steps: [{ ref: "Open visit", action: "press" }] })).ok).toBe(true)
    await vi.waitFor(() => expect(host.querySelectorAll("a")).toHaveLength(4))
    expect(highlighted()).toEqual([])
    host.querySelectorAll<HTMLElement>("main span")[1]!.click()
    await vi.waitFor(() => expect(host.textContent).toBe("Customer"))
    history.back()
    await vi.waitFor(() => expect(highlighted()).toEqual(["second"]))
    expect(document.activeElement).toBe(document.body)
    history.forward()
    await vi.waitFor(() => expect(host.textContent).toBe("Customer"))
    history.back()
    await vi.waitFor(() => expect(highlighted()).toEqual(["second"]))
    const related = host.querySelectorAll("a")[3]!
    related.focus()
    related.click()
    await vi.waitFor(() => expect(host.textContent).toBe("Customer"))
    history.back()
    await vi.waitFor(() => expect(document.activeElement).toBe(host.querySelectorAll("a")[3]!))
    expect(highlighted()).toEqual(["second"])
    returnTarget(history, history.location)?.go()
    await vi.waitFor(() => expect(highlighted()).toEqual(["visit"]))
    await vi.waitFor(() => expect(highlighted()).toEqual([]), { timeout: 3500 })
  } finally {
    uninstall()
    root.unmount()
    host.remove()
    sessionStorage.clear()
  }
})
