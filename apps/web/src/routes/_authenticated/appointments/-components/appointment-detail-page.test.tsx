import type { ComponentProps } from "react"

// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { createElement } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vite-plus/test"

import { LocaleProvider } from "@/lib/locale-context"

import { AppointmentDetailPage } from "./appointment-detail-page"
import { EditAppointmentForm } from "./appointment-edit-modals"

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => createElement("a", null, children),
}))

const appointment = {
  id: "appointment-1",
  name: "Color refresh",
  startsAt: "2026-08-14T09:30:00.000Z",
  client: { id: "client-1", name: "Client One" },
  master: { id: "master-1", name: "Master One" },
  salon: { id: "salon-1", name: "Salon One" },
  personnel: [],
  notes: [],
}

function appointmentPage(props: Partial<ComponentProps<typeof AppointmentDetailPage>> = {}, records = {}) {
  const detailData = {
    appointment,
    appointmentQueryOptions: { queryKey: ["appointment", "appointment-1"] },
    availableHairOrders: [],
    availableHairOrdersLoading: false,
    hairAssigned: [],
    txRows: [],
    totalsByCurrency: new Map(),
    txDefaultCurrency: "EUR",
    ...records,
  } as never
  const defaultProps = {
    isAdmin: true,
    panel: null,
    onPanel: () => {},
    pending: false,
    search: "",
    onSearch: () => {},
    optionsError: false,
    detailData,
    onCreateHairAssigned: () => {},
    onUpdateHairAssigned: () => {},
    onDeleteHairAssigned: () => {},
    onCreateTransaction: () => {},
    onUpdateTransaction: () => {},
    onDeleteTransaction: () => {},
    onUpdateAppointment: () => {},
    onUpdateMaster: () => {},
    onLinkPersonnel: () => {},
  } satisfies ComponentProps<typeof AppointmentDetailPage>

  return (
    <LocaleProvider value={{ locale: "en-US", timeZone: "UTC" }}>
      <AppointmentDetailPage {...defaultProps} {...props} />
    </LocaleProvider>
  )
}
function renderAppointmentDetailPage(props: Partial<ComponentProps<typeof AppointmentDetailPage>> = {}) {
  return renderToStaticMarkup(appointmentPage(props))
}

describe("AppointmentDetailPage", () => {
  it("switches the layout without replacing records or losing staff actions", async () => {
    const host = document.body.appendChild(document.createElement("div"))
    const root = createRoot(host)
    const onPanel = vi.fn<ComponentProps<typeof AppointmentDetailPage>["onPanel"]>()
    try {
      const recordsData = {
        txRows: [
          { id: "in", currency: "EUR", amount: 800 },
          { id: "out", currency: "EUR", amount: -200 },
          { id: "gbp", currency: "GBP", amount: 500 },
        ],
        totalsByCurrency: new Map([
          ["EUR", 600n],
          ["GBP", 500n],
        ]),
      }
      flushSync(() => root.render(appointmentPage({ onPanel }, recordsData)))
      const agent = createAgent()
      const records = host.querySelector(".visitLedger")
      expect(records).toBeTruthy()
      for (const layout of ["financial", "interactive", "classic"]) {
        const result = await agent.act({ steps: [{ ref: "Appointment layout", action: "setValue", args: [layout] }] })
        expect(result.ok).toBe(true)
        await vi.waitFor(() => expect(host.querySelector(".details")?.getAttribute("data-layout")).toBe(layout))
        expect(host.querySelector(".visitLedger")).toBe(records)
        const amounts = Array.from(host.querySelectorAll(".statementTotals dd"), (cell) => cell.textContent)
        expect(amounts).toEqual(layout === "financial" ? ["€8.00", "€-2.00", "€6.00", "£5.00", "£0.00", "£5.00"] : [])
        expect(host.querySelector(".visitSummary")?.textContent).toContain(appointment.client.name)
        expect((await agent.act({ steps: [{ ref: "Change master", action: "press" }] })).ok).toBe(true)
        expect(onPanel).toHaveBeenLastCalledWith({ kind: "master" })
        onPanel.mockClear()
      }
    } finally {
      root.unmount()
      host.remove()
      sessionStorage.removeItem("appointment-layout-preview")
    }
  })
  it("edits the interactive document in place and preserves the original start when renaming", async () => {
    sessionStorage.setItem("appointment-layout-preview", "interactive")
    const host = document.body.appendChild(document.createElement("div"))
    const root = createRoot(host)
    const onUpdateAppointment = vi.fn<ComponentProps<typeof AppointmentDetailPage>["onUpdateAppointment"]>()
    const onPanel = vi.fn<ComponentProps<typeof AppointmentDetailPage>["onPanel"]>()
    try {
      flushSync(() => root.render(appointmentPage({ panel: { kind: "edit" }, onUpdateAppointment, onPanel })))
      expect(host.querySelector('[role="dialog"]')).toBeNull()
      expect(document.activeElement).toBe(host.querySelector('input[name="title"]'))
      const agent = createAgent()
      expect((await agent.act({ steps: [{ ref: "Title", action: "setValue", args: ["Retouch"] }] })).ok).toBe(true)
      await vi.waitFor(() => expect(host.querySelector<HTMLInputElement>('input[name="title"]')?.value).toBe("Retouch"))
      host.querySelector<HTMLButtonElement>('button[type="submit"]')!.click()
      expect(onUpdateAppointment).toHaveBeenCalledWith({
        id: appointment.id,
        name: "Retouch",
        startsAt: appointment.startsAt,
      })
      expect((await agent.act({ steps: [{ ref: "Cancel", action: "press" }] })).ok).toBe(true)
      expect(onPanel).toHaveBeenCalledWith(null)
      flushSync(() => root.render(appointmentPage()))
      expect(document.activeElement).toBe(host.querySelector(".visitHeading > button"))
    } finally {
      root.unmount()
      host.remove()
      sessionStorage.removeItem("appointment-layout-preview")
    }
  })
  it("opens the right editor for the appointment, staff and client", async () => {
    const onPanel = vi.fn<ComponentProps<typeof AppointmentDetailPage>["onPanel"]>()
    const host = document.body.appendChild(document.createElement("div"))
    const root = createRoot(host)
    try {
      flushSync(() => root.render(appointmentPage({ onPanel })))
      const summary = host.querySelector('dl[aria-label="Appointment details"]')
      expect(Array.from(summary!.querySelectorAll("dt"), (term) => term.textContent)).toEqual([
        "Client",
        "Salon",
        "Master",
        "Personnel",
      ])
      expect(summary?.textContent).toContain(appointment.client.name)
      expect(summary?.textContent).toContain(appointment.salon.name)
      expect(summary?.textContent).toContain(appointment.master.name)
      const agent = createAgent()
      for (const [ref, panel] of [
        ["Edit appointment", { kind: "edit" }],
        ["Change master", { kind: "master" }],
        ["Pick personnel", { kind: "people" }],
        ["New transaction for Master One", { kind: "newTx", customer: appointment.master }],
        ["New transaction for Client One", { kind: "newTx", customer: appointment.client }],
        ["Assign hair", { kind: "assign" }],
      ] as const) {
        expect((await agent.act({ steps: [{ ref, action: "press" }] })).ok).toBe(true)
        expect(onPanel).toHaveBeenLastCalledWith(panel)
      }
    } finally {
      root.unmount()
      host.remove()
    }
  })
  it("shows one total without pagination and opens actions for the selected records", async () => {
    const onPanel = vi.fn<ComponentProps<typeof AppointmentDetailPage>["onPanel"]>()
    const tx = {
      id: "tx",
      customer: appointment.client,
      name: "Service",
      currency: "EUR",
      amount: -1250,
      notes: "Deposit",
    }
    const hair = { id: "assignment", weightInGrams: 20, soldFor: 5000, pricePerGram: 250, profit: 1000 }
    const host = document.body.appendChild(document.createElement("div"))
    const root = createRoot(host)
    try {
      flushSync(() =>
        root.render(
          appointmentPage(
            { onPanel },
            {
              txRows: [tx],
              totalsByCurrency: new Map([["EUR", -1250n]]),
              hairAssigned: [hair],
            },
          ),
        ),
      )
      expect(host.querySelector(".outflow")?.textContent).toBe("€-12.50")
      expect(host.querySelector(".note")?.textContent).toBe("Deposit")
      expect(host.querySelector('[data-label="Profit"]')?.textContent).toBe("€10.00")
      const agent = createAgent()
      for (const [ref, kind, row] of [
        ["Edit transaction 1 · Service", "editTx", tx],
        ["Delete transaction 1 · Service", "deleteTx", tx],
        ["Edit hair assignment 1", "editHair", hair],
        ["Delete hair assignment 1", "deleteHair", hair],
      ] as const) {
        expect((await agent.act({ steps: [{ ref, action: "press" }] })).ok).toBe(true)
        expect(onPanel).toHaveBeenLastCalledWith({ kind, row })
      }
      expect(host.querySelector('[data-slot="pagination"]')).toBeNull()
      expect(host.textContent).not.toContain("Page total")
      expect(host.querySelector(".net")?.textContent).toContain("€-12.50")
    } finally {
      root.unmount()
      host.remove()
    }
  })
  it("shows signed appointment totals", () => {
    const html = renderAppointmentDetailPage({
      financeTotals: [
        {
          currency: "EUR",
          total: 3000,
        },
      ],
    })
    expect(html).toContain("Net total")
    expect(html).toContain("€30.00")
    expect(renderAppointmentDetailPage()).not.toContain("Owner remainder")
  })

  it.each([
    "appointment-detail-page.tsx",
    "appointment-dialogs.tsx",
    "detail-ledger.tsx",
    "pick-personnel-modal.tsx",
    "appointment-edit-modals.tsx",
  ])("keeps server state in the route owner for %s", (file) => {
    const source = readFileSync(resolve(import.meta.dirname, file), "utf8")
    expect(source).not.toMatch(/\b(useQuery|useQueries|useSuspenseQuery|useMutation|use\w+Actions)\s*\(/)
    expect(source).not.toMatch(/from ["'](@\/utils\/trpc|@tanstack\/react-query)["']/)
    expect(source).not.toMatch(/from ["'].*\/-actions\//)
  })

  it("clears master search before opening the change master dialog", () => {
    const source = readFileSync(resolve(import.meta.dirname, "../$appointmentId.tsx"), "utf8")

    expect(source).toMatch(/setMasterSearch\(""\)[\s\S]*setPanel\(next\)/)
  })

  it("offers an appointment details edit action", () => {
    const markup = renderAppointmentDetailPage()

    expect(markup).toContain("Edit appointment")
  })

  it("renders start time in the appointment edit modal", () => {
    const markup = renderToStaticMarkup(
      createElement(EditAppointmentForm, {
        currentName: "Color refresh",
        currentStartsAt: "2026-08-14T09:30:00.000Z",
        loading: false,
        onClose: () => {},
        onSubmit: () => {},
      }),
    )

    expect(markup).toContain("Title")
    expect(markup).toContain("Starts at")
    expect(markup).not.toContain("Master")
  })
})

it("displays the last cent of a safe integer exactly in the finance table", () => {
  const amount = Number.MAX_SAFE_INTEGER - 1
  const html = renderAppointmentDetailPage({
    financeTotals: [
      {
        currency: "EUR",
        total: amount,
      },
    ],
  })
  expect(html).toContain("€90071992547409.90")
})
