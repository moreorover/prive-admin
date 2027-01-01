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
  Link: ({ children, search }: { children: React.ReactNode; search?: { fromAppointment?: string } }) =>
    createElement("a", { "data-origin": search?.fromAppointment }, children),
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
    onRemovePersonnel: () => {},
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
  it("opens the right editor for the appointment, staff and client", async () => {
    const onPanel = vi.fn<ComponentProps<typeof AppointmentDetailPage>["onPanel"]>()
    const host = document.body.appendChild(document.createElement("div"))
    const root = createRoot(host)
    try {
      flushSync(() => root.render(appointmentPage({ onPanel })))
      expect(host.querySelector(".visitHeading [role=radiogroup]")).toBeNull()
      expect(host.querySelector("time")?.textContent).toContain("Friday, 14 August 2026")
      const summary = host.querySelector('dl[aria-label="Appointment details"]')
      expect(Array.from(summary!.querySelectorAll("dt"), (term) => term.textContent)).toEqual([
        "Client",
        "Salon",
        "Master",
        "Personnel",
      ])
      expect(Array.from(summary!.querySelectorAll("a"), (link) => link.dataset.origin)).toEqual([
        appointment.id,
        appointment.id,
      ])
      expect(summary?.textContent).toContain(appointment.client.name)
      expect(summary?.textContent).toContain(appointment.salon.name)
      expect(summary?.textContent).toContain(appointment.master.name)
      const agent = createAgent()
      for (const [ref, panel] of [
        ["Edit appointment", { kind: "edit" }],
        ["Change master", { kind: "master" }],
        ["Manage personnel", { kind: "people" }],
        ["New transaction", { kind: "newTx" }],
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
      host.querySelector<HTMLElement>(".note")!.click()
      expect(onPanel).toHaveBeenCalledTimes(1)
      expect(onPanel).toHaveBeenCalledWith({ kind: "editTx", row: tx })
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

    expect(markup).toContain("Appointment name")
    expect(markup).toContain("Date")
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
