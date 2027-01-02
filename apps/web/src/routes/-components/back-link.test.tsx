// @vitest-environment happy-dom
import { createMemoryHistory } from "@tanstack/react-router"
import { createAgent } from "@ui-sdk/react/agent"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { it, expect } from "vite-plus/test"

import { routeFeedback, withReturnNavigation, returnTarget } from "@/lib/return-navigation"

import { BackLink } from "./back-link"
import { NavigationContext } from "./navigation-context"

function start(href: string) {
  return withReturnNavigation(createMemoryHistory({ initialEntries: [href] }))
}

it("returns through nested records, tabs and searches to the original customer results", async () => {
  const results = "/customers?page=5&search=A%20B"
  const history = start(results)
  history.push("/customers/a/appointments")
  history.push("/customers/a/notes")
  history.replace("/customers/a/notes?page=2&search=cut")
  history.push("/customers/a/appointments?page=3")
  history.push("/appointments/b")
  history.push("/customers/c/appointments")
  expect(returnTarget(history, history.location)?.label).toBe("Appointment")
  returnTarget(history, history.location)?.go()
  expect(returnTarget(history, history.location)?.label).toBe("Customer")
  returnTarget(history, history.location)?.go()
  expect(history.location.href).toBe("/customers/a/appointments?page=3")
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() =>
      root.render(
        <NavigationContext.Provider
          value={{ path: history.location.pathname, unassigned: 0, returnTo: returnTarget(history, history.location) }}
        >
          <BackLink fallback={<a href="/customers" aria-label="Customers" />}>Customers</BackLink>
        </NavigationContext.Provider>,
      ),
    )
    expect(host.querySelector("a")?.getAttribute("href")).toBe(results)
    const agent = createAgent()
    expect((await agent.act({ steps: [{ ref: "Customers", action: "press" }] })).ok).toBe(true)
    expect(history.location.href).toBe(results)
  } finally {
    root.unmount()
    host.remove()
  }
})

it.each([
  ["/calendar?date=2026-08-14&view=week", "/appointments/a"],
  ["/hair-sales?page=4&source=stock", "/hair-sales/b"],
  ["/hair-orders?page=2&available=true", "/hair-orders/c"],
  ["/documents?status=assigned&page=6", "/documents/d/match"],
  ["/legal-entities/e/salons", "/salons/new?entityId=e"],
  ["/bank-transactions?page=4", "/legal-entities/e/bank-accounts/a"],
])("restores %s after visiting %s", (list, detail) => {
  const history = start(list)
  history.push(detail)
  returnTarget(history, history.location)?.go()
  expect(history.location.href).toBe(list)
  history.forward()
  expect(returnTarget(history, history.location)?.href).toBe(list)
})
it("keeps the entity directory and account list as distinct return destinations", () => {
  const history = start("/legal-entities?search=studio")
  history.push("/legal-entities/e/overview")
  history.push("/legal-entities/e/bank-accounts")
  history.push("/legal-entities/e/bank-accounts/a")
  expect(returnTarget(history, history.location)?.href).toBe("/legal-entities/e/bank-accounts")
  expect(returnTarget(history, history.location, true)?.href).toBe("/legal-entities?search=studio")
})
it("leaves direct visits and sign-in redirects to the fallback link", () => {
  const history = start("/customers/a/appointments")
  history.push("/customers/a/notes")
  expect(returnTarget(history, history.location)).toBeUndefined()
  history.push("/login")
  history.push("/appointments/b")
  expect(returnTarget(history, history.location)).toBeUndefined()
})

it("names failed routes without exposing IDs and offers a different destination", () => {
  expect(routeFeedback("/dashboard/")).toEqual({ resource: "dashboard", href: "/calendar", action: "Go to calendar" })
  expect(routeFeedback("/customers/record-id/notes")).toEqual({
    resource: "customer details",
    href: "/customers",
    action: "Back to customers",
  })
  expect(routeFeedback("/bank-transactions").resource).toBe("bank transactions")
  expect(routeFeedback("/unknown/private-id").resource).toBe("this page")
})
