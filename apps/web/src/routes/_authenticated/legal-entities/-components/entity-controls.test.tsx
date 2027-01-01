import type { ComponentProps, ReactNode } from "react"

// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { it, expect, vi, afterEach } from "vite-plus/test"

import { OverviewTab } from "../$legalEntityId/-components/overview-page"
import { EntityEditor } from "../$legalEntityId/-components/route-page"
import { SalonsTab } from "../$legalEntityId/-components/salons-page"
import { BankAccountForm } from "../$legalEntityId/bank-accounts/-components/bank-account-form-modals"
import { BankAccountsTab } from "../$legalEntityId/bank-accounts/-components/index-page"
import { LegalEntitiesIndex } from "./index-page"

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, search, params }: { children: ReactNode; to: string; search?: unknown; params?: unknown }) => (
    <a href={to} data-search={JSON.stringify(search)} data-params={JSON.stringify(params)}>
      {children}
    </a>
  ),
}))
vi.mock("../../-components/directory-layout", () => ({
  DirectoryLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))
const entity = {
  id: "one",
  name: "Example",
  registrationNumber: "123",
  vatNumber: null,
  country: "LT",
  type: "LTD",
  defaultCurrency: "EUR",
}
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
    expect((await agent.act({ steps: [{ ref, action: "setValue", args: [value] }] })).ok).toBe(true)
  }
}
afterEach(() => cleanup?.())
function save() {
  const button = document.querySelector<HTMLButtonElement>('button[type="submit"]')
  expect(button?.disabled).toBe(false)
  flushSync(() => button!.click())
}
it("filters by registration and VAT and keeps the unassigned link", async () => {
  const fill = render(
    <LegalEntitiesIndex
      isAdmin
      loading={false}
      entities={[entity, { ...entity, id: "two", registrationNumber: "456", vatNumber: "GB99", name: "Another" }]}
      unassignedCount={4}
    />,
  )
  await fill("Search legal entities", "gb99")
  expect(document.body.textContent).toContain("Another")
  expect(document.body.textContent).not.toContain("Example")
  await fill("Search legal entities", "123")
  expect(document.body.textContent).toContain("Example")
  expect(document.body.textContent).not.toContain("Another")
  const docs = document.querySelector('a[href="/documents"]')
  expect(docs?.textContent).toContain("4")
  expect(docs?.getAttribute("data-search")).toBe(JSON.stringify({ status: "unassigned", page: 1 }))
})
it("validates the name and submits all editable legal entity fields", async () => {
  const submit = vi.fn<ComponentProps<typeof EntityEditor>["onSaveLegalEntity"]>()
  const fill = render(<EntityEditor entity={entity} onEdit={() => {}} savePending={false} onSaveLegalEntity={submit} />)
  await fill("Name", "   ")
  save()
  expect(submit).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain("Name is required")
  await fill("Name", "New name")
  await fill("VAT number", "LT999")
  save()
  expect(submit).toHaveBeenCalledWith({ id: "one", name: "New name", registrationNumber: "123", vatNumber: "LT999" })
})
it("blocks short IBANs and submits a normalized account", async () => {
  const submit = vi.fn<ComponentProps<typeof BankAccountForm>["onSave"]>()
  const fill = render(<BankAccountForm legalEntityId="one" legalEntities={[entity]} pending={false} onSave={submit} />)
  await fill("Display name", "Current")
  await fill("IBAN", "lt00")
  save()
  expect(document.body.textContent).toContain("IBAN looks too short")
  expect(submit).not.toHaveBeenCalled()
  expect(document.querySelector('input[name="iban"]')?.getAttribute("aria-invalid")).toBe("true")
  await fill("IBAN", "lt00 0000 0000 0000 0000")
  expect(document.body.textContent).not.toContain("IBAN looks too short")
  save()
  expect(submit).toHaveBeenCalledWith({
    displayName: "Current",
    legalEntityId: "one",
    currency: "EUR",
    bankName: "",
    swift: "",
    iban: "LT000000000000000000",
  })
})
it("preserves existing account fields after a failed save", () => {
  const account = {
    id: "a",
    legalEntityId: "one",
    iban: "GB000000000000000000",
    currency: "GBP",
    bankName: "Example Bank",
    swift: "EXAMPLE",
    displayName: "Main",
  }
  const submit = vi.fn<ComponentProps<typeof BankAccountForm>["onSave"]>()
  render(
    <BankAccountForm
      legalEntityId="one"
      legalEntities={[entity]}
      bankAccount={account}
      pending={false}
      error="Save failed"
      onSave={submit}
    />,
  )
  expect(document.body.textContent).toContain("Save failed")
  save()
  expect(submit).toHaveBeenCalledWith({
    legalEntityId: "one",
    iban: account.iban,
    currency: "GBP",
    bankName: account.bankName,
    swift: "EXAMPLE",
    displayName: "Main",
  })
})
it("renders totals and signed balances in the account currency", () => {
  render(
    <OverviewTab
      year={2026}
      currentYear={2026}
      legalEntityId="one"
      onYearChange={() => {}}
      bankAccounts={[
        {
          bankAccountId: "a",
          legalEntityName: "Example",
          displayName: "Current",
          iban: "LT123",
          currency: "EUR",
          months: [{ month: 1, in: 1234, out: 1800, balance: -566 }],
          totalIn: 1234,
          totalOut: 1800,
          endingBalance: -566,
        },
      ]}
    />,
  )
  expect(document.querySelector("tbody")?.textContent).toContain("Jan€12.34€18.00€-5.66")
  expect(JSON.parse(document.querySelector("tbody a")!.getAttribute("data-search")!)).toEqual({
    entityId: "one",
    bankAccountId: "a",
    from: "2026-01-01",
    to: "2026-01-31",
    page: 1,
  })
  expect(document.querySelector("tfoot")?.textContent).toContain("Total€12.34€18.00€-5.66")
})

it("restores section links after clearing an empty directory search", () => {
  const onSearch = vi.fn<(value: string) => void>()
  render(
    <LegalEntitiesIndex
      initialSearch="absent"
      onSearch={onSearch}
      isAdmin
      loading={false}
      entities={[entity]}
      unassignedCount={0}
    />,
  )
  expect(document.querySelector("tbody")).toBeNull()
  const clear = document.querySelector<HTMLButtonElement>("button")
  expect(clear?.textContent).toBe("Clear search")
  flushSync(() => clear!.click())
  expect(onSearch).toHaveBeenCalledWith("")
  expect(Array.from(document.querySelectorAll("nav a"), (a) => a.textContent)).toEqual([
    "Overview",
    "Bank accounts",
    "Salons",
  ])
  expect(document.querySelector('a[href="/documents"]')).toBeNull()
})

it("expands account reports independently and retains account and transaction links", () => {
  const account = {
    legalEntityName: "Example",
    currency: "GBP",
    months: [],
    totalIn: 0,
    totalOut: 0,
    endingBalance: 50,
  }
  render(
    <OverviewTab
      year={2026}
      currentYear={2026}
      legalEntityId="one"
      onYearChange={() => {}}
      bankAccounts={[
        { ...account, bankAccountId: "a", displayName: "Main", iban: "GB123" },
        { ...account, bankAccountId: "b", displayName: "Reserve", iban: "GB456" },
      ]}
    />,
  )
  const triggers = document.querySelectorAll<HTMLButtonElement>('[data-slot="accordion-trigger"]')
  expect(triggers[0].getAttribute("aria-expanded")).toBe("true")
  expect(triggers[1].getAttribute("aria-expanded")).toBe("false")
  flushSync(() => triggers[1].click())
  expect(triggers[0].getAttribute("aria-expanded")).toBe("true")
  expect(triggers[1].getAttribute("aria-expanded")).toBe("true")
  expect(document.querySelectorAll('a[href="/bank-transactions"]')).toHaveLength(2)
  expect(document.querySelectorAll('a[href$="/$bankAccountId"]')).toHaveLength(2)
})

it("links each account to its own details and filtered transactions", () => {
  render(
    <BankAccountsTab
      legalEntityId="one"
      legalEntity={{
        bankAccounts: [{ id: "current", displayName: "Main", iban: "LT123", currency: "EUR", bankName: "Bank" }],
      }}
    />,
  )
  expect(document.querySelector("tbody th a")?.getAttribute("data-params")).toBe(
    JSON.stringify({ legalEntityId: "one", bankAccountId: "current" }),
  )
  expect(document.querySelector("tbody td a")?.getAttribute("data-search")).toBe(
    JSON.stringify({ entityId: "one", bankAccountId: "current", page: 1 }),
  )
  expect(document.querySelector('.entityBar a[href$="/$bankAccountId"]')?.getAttribute("data-params")).toBe(
    JSON.stringify({ legalEntityId: "one", bankAccountId: "new" }),
  )
})
it("preserves the current entity on both salon links", () => {
  render(<SalonsTab entityId="one" salons={[{ id: "s1", name: "Studio", address: null }]} />)
  expect(Array.from(document.querySelectorAll("a"), (link) => link.getAttribute("data-search"))).toEqual(
    Array(2).fill(JSON.stringify({ entityId: "one" })),
  )
})
