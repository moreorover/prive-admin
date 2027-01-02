// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { expect, it, vi } from "vite-plus/test"

import type { DetailPanel, DetailProps } from "./appointment-detail-page"

import { AppointmentDialogs } from "./appointment-dialogs"

vi.mock("@/utils/server-url", () => ({ serverUrl: "http://localhost:3000" }))

const customer = { id: "customer", name: "Customer" }
const hair = { id: "assignment", weightInGrams: 24, soldFor: 1234, profit: 42, pricePerGram: 51 }
const transaction = {
  id: "tx",
  customer,
  customerId: customer.id,
  amount: -120,
  currency: "GBP",
  name: "Sale",
  notes: null,
  appointmentId: "booking",
  appointment: null,
  createdAt: "2026-01-01",
} as const
function openPanel(panel: DetailPanel) {
  const agent = createAgent()
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  const save = vi.fn<(payload: unknown) => void>()
  const appointment = {
    id: "booking",
    client: customer,
    salon: customer,
    master: { id: "master", name: "Alex" },
    personnel: [
      { personnelId: "staff", personnel: { name: "Jo" } },
      { personnelId: "staff2", personnel: { name: "Taylor" } },
    ],
    name: "Visit",
    startsAt: "2026-08-01T10:00:00.000Z",
  } as unknown as NonNullable<DetailProps["detailData"]["appointment"]>
  const detailData = {
    appointment,
    txDefaultCurrency: "EUR",
    availableHairOrders: [{ customer, id: "order", uid: 123, weightReceived: 100, weightUsed: 20 }],
  } as unknown as DetailProps["detailData"]
  const props = {
    panel,
    appointment,
    detailData,
    pending: false,
    onPanel: vi.fn<DetailProps["onPanel"]>(),
    options: [{ id: "new", name: "New master" }],
    search: "",
    onDeleteTransaction: save,
    onDeleteHairAssigned: save,
    onCreateTransaction: save,
    onUpdateTransaction: save,
    onUpdateHairAssigned: save,
    onCreateHairAssigned: save,
    onUpdateMaster: save,
    onRemovePersonnel: save,
    onUpdateAppointment: save,
  } as unknown as DetailProps & { appointment: typeof appointment; panel: DetailPanel }
  flushSync(() => root.render(<AppointmentDialogs {...props} />))
  return {
    save,
    click: (text: string) =>
      flushSync(() => {
        const button = Array.from(document.querySelectorAll("button")).find((b) => b.textContent.trim() === text)
        expect(button?.disabled).toBe(false)
        button!.click()
      }),
    fill: async (ref: string, value: string) => {
      expect((await agent.act({ steps: [{ ref, action: "setValue", args: [value] }] })).ok).toBe(true)
    },
    close: () => {
      root.unmount()
      host.remove()
    },
  }
}

it.each([
  ["Customer · Client", "customer"],
  ["Alex · Master", "master"],
  ["Jo · Personnel", "staff"],
  ["Taylor · Personnel", "staff2"],
])("requires an explicit recipient and saves the ID for %s", async (label, id) => {
  const modal = openPanel({ kind: "newTx" })
  try {
    await modal.fill("Amount", "-21.06")
    expect(document.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true)
    document.querySelector("form")!.requestSubmit()
    expect(modal.save).not.toHaveBeenCalled()
    modal.click("Select participant")
    await vi.waitFor(() => expect(document.querySelectorAll('[role="option"]')).toHaveLength(4))
    const option = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
      (el) => el.textContent.trim() === label,
    )
    flushSync(() => option!.click())
    modal.click("Create transaction")
    expect(modal.save).toHaveBeenCalledWith({
      appointmentId: "booking",
      customerId: id,
      amount: -2106,
      currency: "EUR",
      name: null,
      notes: null,
    })
  } finally {
    modal.close()
  }
})
it.each([
  [
    { kind: "editTx", row: transaction },
    "Save changes",
    { id: "tx", amount: -120, currency: "GBP", name: "Sale", notes: null },
  ],
  [{ kind: "editHair", row: hair }, "Save changes", { id: "assignment", weightInGrams: 24, soldFor: 1234 }],
  [{ kind: "deleteHair", row: hair }, "Delete", "assignment"],
  [{ kind: "deleteTx", row: transaction }, "Delete", "tx"],
  [{ kind: "edit" }, "Save changes", { id: "booking", name: "Visit", startsAt: "2026-08-01T10:00:00.000Z" }],
] as const)("submits only the intended action for %j", (panel, label, payload) => {
  const modal = openPanel(panel)
  try {
    expect(modal.save).not.toHaveBeenCalled()
    modal.click(label)
    expect(modal.save).toHaveBeenCalledWith(payload)
  } finally {
    modal.close()
  }
})
it("uses the chosen master customer ID", () => {
  const modal = openPanel({ kind: "master" })
  try {
    modal.click("New master")
    expect(document.querySelector<HTMLInputElement>('input[name="search"]')?.value).toBe("")
    modal.click("Confirm")
    expect(modal.save).toHaveBeenCalledWith({ id: "booking", masterId: "new" })
  } finally {
    modal.close()
  }
})

it("links the chosen order to this appointment and client", async () => {
  const modal = openPanel({ kind: "assign" })
  try {
    modal.click("Select hair order")
    await vi.waitFor(() => expect(document.querySelector('[role="option"]')).toBeTruthy())
    flushSync(() => document.querySelector<HTMLElement>('[role="option"]')!.click())
    modal.click("Assign hair")
    expect(modal.save).toHaveBeenCalledWith({ appointmentId: "booking", clientId: "customer", hairOrderId: "order" })
  } finally {
    modal.close()
  }
})

it.each([
  ["customer", "Customer · Client"],
  ["previous", "Customer · No longer assigned"],
])("keeps the original recipient %s visible and read-only when editing", (id, label) => {
  const modal = openPanel({ kind: "editTx", row: { ...transaction, customerId: id, customer: { ...customer, id } } })
  try {
    expect(document.querySelector(".transactionRecipient strong")?.textContent).toBe(label)
    expect(document.querySelector('[aria-label="Transaction for"]')).toBeNull()
  } finally {
    modal.close()
  }
})

it("removes only the chosen personnel assignment after explicit confirmation", async () => {
  const modal = openPanel({ kind: "people" })
  try {
    const trigger = document.querySelector<HTMLButtonElement>('[aria-label="Remove Taylor from appointment"]')!
    flushSync(() => trigger.click())
    const alert = () => document.querySelector('[role="alertdialog"]')
    expect(alert()?.textContent).toContain("Taylor")
    expect(alert()?.textContent).toContain("transactions and totals will stay unchanged")
    flushSync(() => alert()!.querySelector<HTMLButtonElement>("footer button")!.click())
    expect(modal.save).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(alert()).toBeNull())
    flushSync(() => trigger.click())
    flushSync(() => alert()!.querySelector<HTMLButtonElement>(".danger")!.click())
    expect(modal.save).toHaveBeenCalledExactlyOnceWith("staff2")
  } finally {
    modal.close()
  }
})
