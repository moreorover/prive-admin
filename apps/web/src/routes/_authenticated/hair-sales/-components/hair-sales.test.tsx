// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { readFileSync } from "node:fs"
import { useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { afterEach, it, expect, vi } from "vite-plus/test"

import { hairSalesQueryOptions } from "../-data/index-data"
import { HairSaleDetailPage } from "./hair-sale-id-page"
import { HairSalesPage } from "./index-page"
import { SaleFilters, type Filters } from "./sale-filters"

vi.mock("@/utils/server-url", () => ({ serverUrl: "http://localhost:3000" }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, search }: { children: ReactNode; to: string; search?: unknown }) => (
    <a href={to} data-search={JSON.stringify(search)}>
      {children}
    </a>
  ),
}))
const filters = { month: "2026-12", source: "appointment", search: "Example", page: 2 } as const
const sale = {
  id: "sale",
  client: { id: "client", name: "Example" },
  appointmentId: "appointment",
  hairOrder: { id: "order", uid: 12 },
  createdBy: { name: "Staff" },
  soldAt: "2026-12-10",
  createdAt: "2026-12-10",
  weightInGrams: 12,
  soldFor: 9801,
  profit: -101,
  pricePerGram: 817,
}
let cleanup: (() => void) | undefined
afterEach(() => cleanup?.())
function render(element: ReactNode) {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  cleanup = () => {
    root.unmount()
    host.remove()
  }
  flushSync(() => root.render(element))
  return host
}
function click(label: string) {
  const button = Array.from(document.querySelectorAll("button")).find(
    (el) => el.getAttribute("aria-label") === label || el.textContent.trim() === label,
  )
  expect(button?.disabled).toBe(false)
  flushSync(() => button!.click())
}
it("sends trimmed order numbers and UTC year boundaries to the paged list", () => {
  const { queryKey } = hairSalesQueryOptions({ ...filters, search: " #12 " })
  expect(queryKey).toEqual([
    ["hairAssigned", "list"],
    {
      type: "query",
      input: {
        page: 2,
        pageSize: 25,
        source: "appointment",
        search: "12",
        from: new Date("2026-12-01T00:00:00Z"),
        to: new Date("2027-01-01T00:00:00Z"),
      },
    },
  ])
})
it("supports labeled search and source changes and resets the page", async () => {
  const change = vi.fn<Filters["onSearchChange"]>()
  const agent = createAgent()
  function ControlledFilters() {
    const [search, setSearch] = useState("")
    return (
      <SaleFilters
        source="all"
        searchValue={search}
        onSearchChange={(next) => {
          if (next.search !== undefined) setSearch(next.search)
          change(next)
        }}
      />
    )
  }
  render(<ControlledFilters />)
  expect((await agent.act({ steps: [{ ref: "Search hair sales", action: "setValue", args: ["Example"] }] })).ok).toBe(
    true,
  )
  expect(change).toHaveBeenCalledWith({ search: "Example", page: 1 })
  click("Individual")
  expect(change).toHaveBeenCalledWith({ source: "individual", page: 1 })
})
it("allows changing years, selecting a month and clearing it", async () => {
  const change = vi.fn<Filters["onSearchChange"]>()
  render(<SaleFilters source="all" month="2026-12" searchValue="" onSearchChange={change} />)
  click("Dec 2026")
  await vi.waitFor(() => expect(document.querySelector('[aria-label="Next year"]')).toBeTruthy())
  click("Next year")
  click("February 2027")
  expect(change).toHaveBeenCalledWith({ page: 1, month: "2027-02" })
  click("Clear month")
  expect(change).toHaveBeenLastCalledWith({ page: 1, month: undefined })
})
it("keeps context on the sale link, shows signed amounts and pages through results", () => {
  const change = vi.fn<Filters["onSearchChange"]>()
  const host = render(
    <HairSalesPage
      page={2}
      source="appointment"
      month={filters.month}
      searchValue="Example"
      onSearchChange={change}
      isLoading={false}
      onReset={() => {}}
      data={{ items: [sale], totalCount: 53 }}
    />,
  )
  expect(host.textContent).toContain("€98.01")
  expect(host.textContent).toContain("€8.17")
  expect(host.querySelector("tbody th")?.textContent).toContain("Appointment")
  expect(host.querySelector(".profit")?.getAttribute("data-loss")).toBe("true")
  expect(host.textContent).toContain("€-1.01")
  expect(host.querySelector('a[href^="/hair-sales/"]')?.getAttribute("data-search")).toBe("true")
  click("Next page")
  expect(change).toHaveBeenCalledWith({ page: 3 })
})
it.each([
  ["appointment", "/appointments/$appointmentId"],
  [null, "/customers/$customerId/hair-sales"],
] as const)("returns to the filtered list and links the source for %s", (appointmentId, path) => {
  const host = render(<HairSaleDetailPage sale={{ ...sale, appointmentId }} filters={filters} />)
  expect(host.querySelector('a[href="/hair-sales"]')?.getAttribute("data-search")).toBe(JSON.stringify(filters))
  expect(Array.from(host.querySelectorAll("a"), (a) => a.getAttribute("href"))).toContain(path)
  expect(host.textContent).toContain("€8.17")
})
it.each(["index-page", "hair-sale-id-page", "sale-filters", "route-page"])("keeps server state outside %s", (file) => {
  expect(readFileSync(new URL(file + ".tsx", import.meta.url), "utf8")).not.toMatch(
    /use(Query|Mutation|\w+Actions)\(|@\/utils\/trpc|@tanstack\/react-query/,
  )
})

it("can reset active filters without waiting for an empty result", () => {
  const reset = vi.fn<() => void>()
  const host = render(
    <HairSalesPage
      page={1}
      source="individual"
      searchValue=""
      onSearchChange={() => {}}
      isLoading={false}
      onReset={reset}
      data={{ items: [{ ...sale, appointmentId: null }], totalCount: 1 }}
    />,
  )
  expect(host.querySelector("tbody th")?.textContent).toContain("Individual")
  click("Clear filters")
  expect(reset).toHaveBeenCalledOnce()
})

it("uses the recorded profit for cost and margin even when the gram price is rounded", () => {
  const host = render(<HairSaleDetailPage sale={sale} filters={filters} />)
  expect(host.querySelector(".saleProfit dd")?.textContent).toBe("€-1.01")
  expect(host.querySelector(".saleProfit")?.getAttribute("data-loss")).toBe("true")
  expect(host.querySelector("dl")?.textContent).toContain("€99.02")
  expect(host.querySelector("dl")?.textContent).toContain("-1.0%")
})
it("does not display a margin on zero revenue", () => {
  const host = render(<HairSaleDetailPage sale={{ ...sale, soldFor: 0 }} filters={{}} />)
  expect(host.querySelector("dl > div:last-child dd")?.textContent).toBe("—")
})
