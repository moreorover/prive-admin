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
    master: customer,
    personnel: [],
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

it("creates a signed transaction for the selected customer in minor units", async () => {
  const modal = openPanel({ kind: "newTx", customer })
  try {
    await modal.fill("Amount", "-21.06")
    modal.click("Create transaction")
    expect(modal.save).toHaveBeenCalledWith({
      appointmentId: "booking",
      customerId: "customer",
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
