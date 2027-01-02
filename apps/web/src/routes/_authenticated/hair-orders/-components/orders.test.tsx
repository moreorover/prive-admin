import type { ReactNode, ComponentProps } from "react"

// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { readFileSync } from "node:fs"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vite-plus/test"

import { orderListOptions } from "../-data/order-list"
import { HairOrderDetailPage, type OrderPanel } from "./hair-order-id-page"
import { HairOrdersPage } from "./index-page"
import { OrderForm, type OrderValues } from "./order-form"

vi.mock("@/utils/server-url", () => ({ serverUrl: "http://localhost:3000" }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}))
const noop = () => {}
const customer = { id: "customer", name: "Customer A" }
const customers = { options: [customer], search: "", setSearch: noop, more: false, searching: false, error: undefined }
const order = {
  id: "order",
  uid: 42,
  customer,
  customerId: customer.id,
  placedAt: "2026-09-10",
  arrivedAt: null,
  status: "PENDING",
  weightReceived: 500,
  weightUsed: 125,
  total: 12345,
  pricePerGram: 0,
}
const row = {
  id: "assignment",
  client: customer,
  weightInGrams: 125,
  soldFor: 7200,
  pricePerGram: 58,
  profit: 4100,
  soldAt: "2026-09-12",
}
let cleanup: (() => void) | undefined
function mount(element: ReactNode) {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  cleanup = () => {
    root.unmount()
    host.remove()
  }
  flushSync(() => root.render(element))
  const agent = createAgent()
  return async (ref: string, value: string) => {
    expect((await agent.act({ steps: [{ ref, action: "setValue", args: [value] }] })).ok).toBe(true)
  }
}
afterEach(() => cleanup?.())
function button(name: string) {
  return Array.from(document.querySelectorAll("button")).find(
    (el) => el.textContent.trim() === name || el.getAttribute("aria-label") === name,
  )!
}
function press(name: string) {
  expect(button(name)?.disabled).toBe(false)
  flushSync(() => button(name).click())
}
async function choose(label: string, option: string) {
  press(label)
  await vi.waitFor(() => expect(document.querySelector('[role="option"]')).toBeTruthy())
  flushSync(() =>
    Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'))
      .find((el) => el.textContent === option)!
      .click(),
  )
}
it("creates a pending order with the chosen customer and exact cents", async () => {
  const save = vi.fn<(v: OrderValues) => void>()
  const fill = mount(<OrderForm customers={customers} pending={false} close={noop} save={save} />)
  expect(button("Create order").disabled).toBe(true)
  await choose("Select customer", "Customer A")
  await fill("Received (g)", "450")
  await fill("Total (€)", "128,09")
  press("Create order")
  expect(save).toHaveBeenCalledWith({
    customerId: "customer",
    placedAt: null,
    arrivedAt: null,
    status: "PENDING",
    weightReceived: 450,
    weightUsed: 0,
    total: 12809,
  })
})
it("preserves assigned stock and the customer when editing an order", async () => {
  const save = vi.fn<(v: OrderValues) => void>()
  const fill = mount(<OrderForm order={order} pending={false} close={noop} save={save} />)
  await fill("Received (g)", "124")
  expect(button("Save changes").disabled).toBe(true)
  await fill("Received (g)", "200")
  await fill("Total (€)", "12.345")
  expect(button("Save changes").disabled).toBe(true)
  await fill("Total (€)", "12.34")
  await choose("Pending", "Completed")
  press("Save changes")
  expect(save).toHaveBeenCalledWith({
    customerId: "customer",
    placedAt: "2026-09-10",
    arrivedAt: null,
    status: "COMPLETED",
    weightReceived: 200,
    weightUsed: 125,
    total: 1234,
  })
})
it("filters server-side and resets pagination when stock availability changes", () => {
  const search = vi.fn<(value: unknown) => void>()
  mount(
    <HairOrdersPage
      customers={customers}
      search={{ page: 2, status: "PENDING" }}
      onSearch={search}
      open={false}
      onOpen={noop}
      pending={false}
      onCreate={noop}
      data={{ items: [order], totalCount: 26 }}
    />,
  )
  expect(document.body.textContent).toContain("375 g")
  const meter = document.querySelector('[role="meter"]')
  expect(meter?.getAttribute("aria-valuenow")).toBe("375")
  expect(meter?.getAttribute("aria-valuemax")).toBe("500")
  press("Completed")
  expect(search).toHaveBeenCalledWith({ page: 1, status: "COMPLETED" })
  press("Clear filters")
  expect(search).toHaveBeenCalledWith({})
  flushSync(() => document.querySelector<HTMLElement>('[role="checkbox"]')!.click())
  expect(search).toHaveBeenCalledWith({ page: 1, status: "PENDING", available: true })
  expect(orderListOptions({ page: 1, status: "PENDING", available: true }).queryKey).toEqual([
    ["hairOrders", "list"],
    { type: "query", input: { page: 1, pageSize: 25, status: "PENDING", availability: "availableForAssignment" } },
  ])
})
function details(panel: OrderPanel | null) {
  const data = {
    hairOrder: { ...order, hairAssigned: [row], notes: [{ id: "note", note: "Test note", createdAt: "2026-09-10" }] },
    availableHairOrders: [order],
  } as unknown as ComponentProps<typeof HairOrderDetailPage>["detailData"]
  const save = vi.fn<(v: unknown) => void>()
  const changePanel = vi.fn<(v: OrderPanel | null) => void>()
  const recalculate = vi.fn<() => void>()
  mount(
    <HairOrderDetailPage
      detailData={data}
      panel={panel}
      customers={customers}
      onPanel={changePanel}
      pending={false}
      recalculatePending={false}
      onRecalculate={recalculate}
      onCreate={save}
      onUpdate={save}
      onDelete={save}
      onUpdateOrder={save}
    />,
  )
  return { save, recalculate, changePanel }
}
it("shows notes and runs price recalculation only on request", () => {
  const { recalculate } = details(null)
  expect(document.querySelector("tbody")?.textContent).toContain("€72.00")
  press("Notes 1")
  expect(document.body.textContent).toContain("Test note")
  press("Assignments 1")
  expect(document.body.textContent).toContain("Recalculate to update")
  expect(recalculate).not.toHaveBeenCalled()
  press("Recalculate")
  expect(recalculate).toHaveBeenCalledOnce()
})
it("defaults to this client and order when stock is available", () => {
  const { save } = details({ kind: "assign" })
  flushSync(() => document.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click())
  expect(save).toHaveBeenCalledWith({ hairOrderId: "order", clientId: "customer", appointmentId: null })
})
it("requires confirmation before removing the selected assignment", () => {
  const { save } = details({ kind: "deleteSale", row })
  expect(save).not.toHaveBeenCalled()
  press("Delete")
  expect(save).toHaveBeenCalledWith("assignment")
})
it.each([
  "index-page",
  "order-stock",
  "order-form",
  "hair-order-id-page",
  "route-page",
  "../../-components/hair-sale-row",
  "../../-components/directory-layout",
])("keeps server state outside %s", (file) => {
  expect(readFileSync(new URL(file + ".tsx", import.meta.url), "utf8")).not.toMatch(
    /use(Query|Mutation|\w+Actions)\(|@\/utils\/trpc|@tanstack\/react-query/,
  )
})

it("routes assignment and order actions to the selected record", () => {
  const { changePanel } = details(null)
  press("Edit order")
  press("Assign hair")
  press("Edit assignment for Customer A, row 1")
  press("Delete assignment for Customer A, row 1")
  expect(changePanel.mock.calls).toEqual([
    [{ kind: "edit" }],
    [{ kind: "assign" }],
    [{ kind: "editSale", row }],
    [{ kind: "deleteSale", row }],
  ])
})
