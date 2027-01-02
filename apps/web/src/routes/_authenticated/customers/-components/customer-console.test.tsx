import type { ReactNode } from "react"

// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { readFileSync } from "node:fs"
import { useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { expect, it, vi, afterEach } from "vite-plus/test"

import { CustomerAppointmentsPage } from "../$customerId/-components/appointments-page"
import { NotesPage } from "../$customerId/-components/notes-page"
import { CustomerDetailPage } from "../$customerId/-components/route-page"
import { HairForm } from "../../-components/hair-sale-form"
import { Pages } from "./customer-controls"
import { CustomerFormDialog } from "./customer-form-dialog"
import { CustomersPage } from "./index-page"

vi.mock("@/utils/server-url", () => ({ serverUrl: "http://localhost:3000" }))
vi.mock("@tanstack/react-router", () => ({
  Outlet: () => null,
  useLocation: () => ({ pathname: "/customers/id/appointments" }),
  Link: ({ children, to, params }: { children: ReactNode; to: string; params?: { appointmentId?: string } }) => (
    <a href={params?.appointmentId ? to.replace("$appointmentId", params.appointmentId) : to}>{children}</a>
  ),
}))
let cleanup: () => void
function render(element: ReactNode) {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  cleanup = () => {
    root.unmount()
    host.remove()
  }
  flushSync(() => root.render(element))
  const agent = createAgent()
  return async (ref: string, value: string) => {
    const result = await agent.act({ steps: [{ ref, action: "setValue", args: [value] }] })
    expect(result.ok).toBe(true)
  }
}
afterEach(() => cleanup?.())
const noop = () => {}
function click(label: string) {
  const button = Array.from(document.querySelectorAll("button")).find(
    (b) => b.textContent.trim() === label || b.getAttribute("aria-label") === label,
  )
  expect(button?.disabled).toBe(false)
  flushSync(() => button!.click())
}
it.each([true, false])("submits trimmed contact details through labeled controls (editing %s)", async (edit) => {
  const save = vi.fn<(v: unknown) => void>()
  const fill = render(
    <CustomerFormDialog
      customer={edit ? { name: "Before", phoneNumber: "123" } : undefined}
      close={noop}
      pending={false}
      save={save}
    />,
  )
  await fill("Name", "  Example  ")
  await fill("Phone number", edit ? "" : " +123 ")
  click(edit ? "Save changes" : "Create customer")
  expect(save).toHaveBeenCalledWith({ name: "Example", phoneNumber: edit ? null : "+123" })
})
it("changes result pages", () => {
  const change = vi.fn<(n: number) => void>()
  render(<Pages page={2} count={81} size={10} change={change} />)
  click("Next page")
  expect(change).toHaveBeenCalledWith(3)
})
function renderProfile(fromAppointment?: string, admin = false) {
  const changeTab = vi.fn<(active: string, next: string | null) => void>()
  const edit = vi.fn<(open: boolean) => void>()
  const register = vi.fn<(type: string) => void>()
  render(
    <CustomerDetailPage
      customerId="c"
      fromAppointment={fromAppointment}
      customer={{ id: "c", name: "Customer", phoneNumber: null, personnel: null }}
      summary={{
        appointmentCount: 2,
        transactionSumsMinor: { GBP: -10, EUR: 123 },
        hairAssignedProfitSum: 12,
        hairAssignedSoldForSum: 20,
        hairAssignedWeightInGramsSum: 2,
        noteCount: 1,
        customerCreatedAt: "2026-09-10",
      }}
      onCreatePersonnel={admin ? register : undefined}
      createPersonnelPending={false}
      editOpen={false}
      updatePending={false}
      onEditOpenChange={edit}
      onUpdateCustomer={noop}
      onTabChange={changeTab}
    />,
  )
  return { changeTab, edit, register }
}
it.each([
  [undefined, "Customers", "/customers"],
  ["visit-1", "Appointment", "/appointments/visit-1"],
])("links the customer profile back to %s", (origin, label, href) => {
  renderProfile(origin)
  const link = document.querySelector(".profileBar a")
  expect(link?.textContent).toBe(label)
  expect(link?.getAttribute("href")).toBe(href)
})
it.each([true, false])("keeps staff registration admin-only (admin %s)", async (admin) => {
  const { changeTab, edit, register } = renderProfile(undefined, admin)
  expect(document.body.textContent?.includes("Register staff")).toBe(admin)
  expect(document.body.textContent).toContain("€1.23")
  expect(document.body.textContent).toContain("£-0.10")
  expect(document.querySelector("aside")?.textContent).toContain("€12.00")
  expect(document.querySelector("[role=tab][aria-selected=true]")?.textContent).toBe("Appointments")
  click("Notes")
  expect(changeTab).toHaveBeenCalledWith("appointments", "notes")
  click("Edit customer")
  expect(edit).toHaveBeenCalledWith(true)
  if (admin) {
    click("Register staff")
    await vi.waitUntil(() => document.querySelector("[role=menuitem]"))
    const option = Array.from(document.querySelectorAll<HTMLElement>("[role=menuitem]")).find(
      (el) => el.textContent === "Register as assistant",
    )
    flushSync(() => option!.click())
  }
  expect(register.mock.calls).toEqual(admin ? [["assistant"]] : [])
})
it.each([true, false])("adds and confirms removal of customer notes (deleting %s)", async (remove) => {
  const save = vi.fn<(value: unknown) => void>()
  const fill = render(
    <NotesPage
      customerId="c"
      page={1}
      open={!remove}
      onOpen={noop}
      deleting={remove ? "n" : null}
      onDeleting={noop}
      deletePending={false}
      searchValue=""
      data={{ items: [{ id: "n", note: "Example", createdAt: "2026-09-10" }], totalCount: 1 }}
      createPending={false}
      onCreateNote={save}
      onDeleteNote={save}
      onSearchChange={noop}
      onPageChange={noop}
    />,
  )
  expect(save).not.toHaveBeenCalled()
  if (remove) click("Delete")
  else {
    await fill("Note", "Example")
    flushSync(() => document.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click())
  }
  expect(save).toHaveBeenCalledWith(remove ? "n" : { customerId: "c", note: "Example" })
})
it("sends the local sale date and exact cents for an individual sale", () => {
  const save = vi.fn<(payload: unknown) => void>()
  render(
    <HairForm
      individual
      row={{ id: "sale", weightInGrams: 12, soldFor: 1234, profit: 1, pricePerGram: 100, soldAt: "2026-09-10" }}
      detailData={{ availableHairOrders: [], availableHairOrdersLoading: false, ordersError: false }}
      pending={false}
      onCreate={noop}
      close={noop}
      onUpdateHairAssigned={save}
    />,
  )
  click("Save changes")
  expect(save).toHaveBeenCalledWith({ id: "sale", weightInGrams: 12, soldFor: 1234, soldAt: new Date(2026, 8, 10) })
})
it("books the current client using the selected master and salon", async () => {
  const save = vi.fn<(payload: unknown) => void>()
  const fill = render(
    <CustomerAppointmentsPage
      customerId="c"
      date="2027-01-03"
      onDate={noop}
      visits={[]}
      page={1}
      searchValue=""
      data={undefined}
      createDialogOpen
      masterSearch=""
      masterCustomersData={{ items: [{ name: "Master A", id: "m" }] }}
      salonsData={{ items: [{ name: "Salon B", id: "s" }] }}
      createPending={false}
      onCreateAppointment={save}
      onCreateDialogOpenChange={noop}
      onMasterSearchChange={noop}
      onSearchChange={noop}
      onPageChange={noop}
    />,
  )
  await fill("Appointment name", "Cut")
  await fill("Start time", "1015")
  for (const field of ["Select master", "Select salon"]) {
    click(field)
    await vi.waitFor(() => expect(document.querySelector('[role="option"]')).toBeTruthy())
    flushSync(() => document.querySelector<HTMLElement>('[role="option"]')!.click())
  }
  click("Create appointment")
  expect(save).toHaveBeenCalledWith({
    name: "Cut",
    clientId: "c",
    masterId: "m",
    salonId: "s",
    startsAt: new Date(2027, 0, 3, 10, 15).toISOString(),
  })
})
it.each([
  "index-page",
  "route-page",
  "customer-form-dialog",
  "customer-controls",
  "customer-dialogs",
  "../$customerId/-components/appointments-page",
  "../$customerId/-components/notes-page",
  "../$customerId/-components/hair-sales-page",
  "../$customerId/-components/route-page",
])("keeps server state out of %s", (file) => {
  expect(readFileSync(new URL(file + ".tsx", import.meta.url), "utf8")).not.toMatch(
    /use(Query|Mutation|\w+Actions)\(|@\/utils\/trpc|@tanstack\/react-query/,
  )
})

it("opens the new customer form on demand and forwards the entered name", async () => {
  const save = vi.fn<(v: unknown) => void>()
  const fill = render(
    <CustomersPage
      page={1}
      searchValue=""
      data={{ items: [], totalCount: 0 }}
      createCustomerPending={false}
      onCreateCustomer={save}
      open
      onOpen={noop}
      onSearchChange={noop}
      onPageChange={noop}
    />,
  )
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy())
  await fill("Name", "Customer A")
  click("Create customer")
  expect(save).toHaveBeenCalledWith({ name: "Customer A", phoneNumber: null })
})

it("searches the directory and keeps the customer phone action separate from the profile", async () => {
  const search = vi.fn<(v: string) => void>()
  const open = vi.fn<(v: boolean) => void>()
  function Directory() {
    const [value, setValue] = useState("")
    return (
      <CustomersPage
        page={1}
        searchValue={value}
        data={{ items: [{ id: "a", name: "Ada", phoneNumber: "+123", createdAt: "2026-09-10" }], totalCount: 1 }}
        createCustomerPending={false}
        onCreateCustomer={noop}
        open={false}
        onOpen={open}
        onSearchChange={(next) => {
          search(next)
          setValue(next)
        }}
        onPageChange={noop}
      />
    )
  }
  const fill = render(<Directory />)
  expect(document.querySelector("tbody th a")?.textContent).toBe("Ada")
  expect(document.querySelector("tbody td a")?.getAttribute("href")).toBe("tel:+123")
  await fill("Search customers", "123")
  expect(search).toHaveBeenCalledWith("123")
  click("New customer")
  expect(open).toHaveBeenCalledWith(true)
})

it.each(["Cancel", "Close dialog"])("dismisses a customer draft with %s without saving", async (label) => {
  const close = vi.fn<() => void>()
  const save = vi.fn<(v: unknown) => void>()
  const fill = render(<CustomerFormDialog close={close} pending={false} save={save} />)
  await fill("Name", "Draft")
  click(label)
  expect(close).toHaveBeenCalledOnce()
  expect(save).not.toHaveBeenCalled()
})

it("keeps the customer editor open while saving", () => {
  const close = vi.fn<() => void>()
  const save = vi.fn<(v: unknown) => void>()
  render(<CustomerFormDialog close={close} customer={{ name: "Client", phoneNumber: null }} pending save={save} />)
  expect(document.querySelector('[role="dialog"]')?.getAttribute("aria-busy")).toBe("true")
  document.querySelector("form")!.requestSubmit()
  expect(save).not.toHaveBeenCalled()
  const dismiss = document.querySelector<HTMLButtonElement>('button[aria-label="Close dialog"]')
  expect(dismiss?.disabled).toBe(true)
  dismiss?.click()
  expect(close).not.toHaveBeenCalled()
})
