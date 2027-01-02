import type { ReactNode, ComponentProps } from "react"

// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { it, expect, vi, afterEach } from "vite-plus/test"

import { BankAttachmentExport } from "@/components/bank-transactions/bank-attachment-export"
import {
  CashTransactionForm,
  type CashTransactionFormSubmit,
} from "@/components/cash-transactions/cash-transaction-form"
import { LoadError, EmptyState } from "@/components/page-state"
import SignInForm from "@/components/sign-in-form"
import { touch } from "@/lib/test-touch"
import { PageData } from "@/routes/-data/page-data"

import { CalendarPage } from "../_authenticated/-components/calendar-page"
import { DashboardPage } from "../_authenticated/-components/dashboard-page"
import { ProfilePage } from "../_authenticated/-components/profile-page"
import { CreateUserDialog } from "../_authenticated/admin/-components/user-dialogs"
import { DocumentMatchPage } from "../_authenticated/documents/$documentId/-components/match-page"
import { DocumentsPage } from "../_authenticated/documents/-components/index-page"
import { SalonEdit } from "../_authenticated/salons/-components/salon-id-page"
import { TwoFactorPage } from "./two-factor-page"

vi.mock("@/utils/server-url", () => ({ serverUrl: "http://localhost:3000", apiUrl: (s: string) => s }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))
vi.mock("./access-layout", () => ({ AccessLayout: ({ children }: { children: ReactNode }) => <main>{children}</main> }))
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
function click(label: string) {
  const button = Array.from(document.querySelectorAll<HTMLElement>("button,[role=option],[role=checkbox]")).find(
    (el) => el.getAttribute("aria-label") === label || el.textContent.trim() === label,
  )
  expect(button).toBeDefined()
  flushSync(() => button!.click())
}
it("sends a signed cash amount in minor units and keeps the selected customer", async () => {
  const submit = vi.fn<(v: CashTransactionFormSubmit) => void>()
  const close = vi.fn<() => void>()
  const fill = render(
    <CashTransactionForm
      onClose={close}
      customers={[{ id: "c", name: "Customer A" }]}
      customerSearch=""
      onCustomerSearchChange={() => {}}
      initialValues={{
        customerId: "c",
        createdAt: "2026-12-22",
        currency: "EUR",
        description: "",
        notes: "",
        amountMajor: 0,
      }}
      submitLabel="Save"
      onSubmit={submit}
    />,
  )
  click("Cancel")
  expect(close).toHaveBeenCalledOnce()
  expect(submit).not.toHaveBeenCalled()
  click("Save")
  expect(submit).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain("Amount cannot be zero")
  await vi.waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Signed amount"))
  expect(document.activeElement?.getAttribute("aria-invalid")).toBe("true")
  await fill("Signed amount", "-12.34")
  expect(document.body.textContent).not.toContain("Amount cannot be zero")
  await fill("Description", "  Supplies  ")
  click("Save")
  expect(submit).toHaveBeenCalledWith({
    customerId: "c",
    createdAt: "2026-12-22",
    currency: "EUR",
    description: "Supplies",
    notes: null,
    amount: -1234,
  })
})
it("supports passkey sign-in and validates email before submitting", async () => {
  const passkey = vi.fn<() => void>()
  const signIn = vi.fn<ComponentProps<typeof SignInForm>["handleSubmit"]>()
  const fill = render(
    <SignInForm submitting={false} passkeySubmitting={false} handleSubmit={signIn} handlePasskeySignIn={passkey} />,
  )
  click("Sign in with a passkey")
  expect(passkey).toHaveBeenCalledOnce()
  click("Sign In")
  expect(signIn).not.toHaveBeenCalled()
  await fill("Email", "test@example.com")
  click("Show Password")
  await fill("Password", "example-password")
  click("Sign In")
  expect(signIn).toHaveBeenCalledWith({ email: "test@example.com", password: "example-password", rememberMe: true })
})
it("rejects incomplete verification codes", async () => {
  const submit = vi.fn<(values: { code: string }) => void>()
  const fill = render(<TwoFactorPage submitting={false} submit={submit} />)
  await fill("Authentication code", "1234")
  click("Verify and sign in")
  expect(submit).not.toHaveBeenCalled()
  await fill("Authentication code", "123456")
  click("Verify and sign in")
  expect(submit.mock.calls[0]?.[0]).toEqual({ code: "123456" })
})
it("books the chosen calendar time with all three selected resources", async () => {
  const submit = vi.fn<ComponentProps<typeof CalendarPage>["onCreateAppointment"]>()
  let finishLoading: () => void
  function Calendar() {
    const [loading, setLoading] = useState(true)
    finishLoading = () => setLoading(false)
    const [open, setOpen] = useState(false)
    return (
      <CalendarPage
        date="2026-12-22"
        view="day"
        appointmentsData={
          loading
            ? undefined
            : [
                { id: "2", name: "Later", startsAt: new Date(2026, 11, 22, 17) },
                { id: "1", name: "Earlier", startsAt: new Date(2026, 11, 22, 9) },
                { id: "3", name: "Tomorrow", startsAt: new Date(2026, 11, 23, 9) },
              ]
        }
        loading={loading}
        createOpen={open}
        createPending={false}
        onCreateOpenChange={setOpen}
        onCreateAppointment={submit}
        onOpenAppointment={() => {}}
        onViewChange={() => {}}
        onDateChange={() => {}}
        clientSearch=""
        masterSearch=""
        onClientSearchChange={() => {}}
        onMasterSearchChange={() => {}}
        clientCustomersData={{ items: [{ id: "c", name: "Client A" }] }}
        masterCustomersData={{ items: [{ id: "m", name: "Master A" }] }}
        salonsData={{ items: [{ id: "s", name: "Salon A" }] }}
      />
    )
  }
  const fill = render(<Calendar />)
  expect(document.querySelector(".calendarGrid")?.getAttribute("aria-busy")).toBe("true")
  expect(document.querySelector('[aria-label="Book on 2026-12-22"]:disabled')).toBeTruthy()
  expect(document.querySelector<HTMLButtonElement>('[aria-label="Next day"]')?.disabled).toBe(false)
  flushSync(() => finishLoading())
  expect(document.querySelector(".calendarGrid")?.getAttribute("aria-busy")).toBe("false")
  expect(document.querySelector<HTMLButtonElement>('[aria-label="Book on 2026-12-22"]')?.disabled).toBe(false)
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(document.querySelector(".dateAnchor")?.getAttribute("aria-label")).toContain("Tue, 22 Dec")
  expect(Array.from(document.querySelectorAll(".calendarEvent b"), (el) => el.textContent)).toEqual([
    "Earlier",
    "Later",
  ])
  click("Book on 2026-12-22")
  click("Book 2026-12-22 at 11:30")
  await vi.waitFor(() => expect(document.querySelector<HTMLInputElement>('input[name="start"]')?.value).toBe("11:30"))
  await fill("Appointment name", "Consultation")
  click("Pick time")
  click("10:15")
  for (const field of ["Client", "Master", "Salon"]) {
    click(field)
    click(field + " A")
  }
  click("Create appointment")
  expect(submit).toHaveBeenCalledWith({
    name: "Consultation",
    clientId: "c",
    masterId: "m",
    salonId: "s",
    startsAt: new Date(2026, 11, 22, 10, 15).toISOString(),
  })
})
it("filters the agenda, carries selections to the next date and preselects booking resources", async () => {
  const viewChange = vi.fn<ComponentProps<typeof CalendarPage>["onViewChange"]>()
  const visit = vi.fn<(id: string) => void>()
  function Calendar() {
    const [date, setDate] = useState("2026-07-31")
    const [open, setOpen] = useState(false)
    return (
      <CalendarPage
        date={date}
        view="day"
        appointmentsData={
          date === "2026-07-31"
            ? [
                {
                  id: "1",
                  name: "Colour",
                  startsAt: date + "T10:00:00",
                  master: { id: "a", name: "Asta" },
                  salon: { id: "s", name: "Centre" },
                },
                {
                  id: "2",
                  name: "Cut",
                  startsAt: date + "T10:00:00",
                  master: { id: "b", name: "Bea" },
                  salon: { id: "t", name: "North" },
                },
              ]
            : []
        }
        loading={false}
        createOpen={open}
        createPending={false}
        onCreateOpenChange={setOpen}
        onCreateAppointment={() => {}}
        onOpenAppointment={visit}
        onViewChange={viewChange}
        onDateChange={setDate}
        clientSearch=""
        masterSearch=""
        onClientSearchChange={() => {}}
        onMasterSearchChange={() => {}}
        clientCustomersData={undefined}
        masterCustomersData={undefined}
        salonsData={undefined}
      />
    )
  }
  render(<Calendar />)
  const controls = createAgent()
    .snapshot()
    .map((item) => item.label)
  expect(controls).toEqual(expect.arrayContaining(["Next day", "New appointment", "All stylists", "All salons"]))
  expect(document.querySelectorAll(".calendarEvent")).toHaveLength(2)
  click("All stylists")
  click("Bea")
  expect(document.querySelectorAll(".calendarEvent")).toHaveLength(1)
  const event = document.querySelector<HTMLButtonElement>(".calendarEvent")!
  expect(touch(event, "touchstart", 370)).toBe(true)
  expect(touch(event, "touchmove", 180, 25)).toBe(true)
  expect(touch(event, "touchend", 80, 40)).toBe(false)
  expect(event.hasAttribute("data-row-pressed")).toBe(false)
  expect(visit).not.toHaveBeenCalled()
  expect(touch(event, "touchstart", 370, 50)).toBe(true)
  expect(touch(event, "touchend", 371, 100)).toBe(true)
  flushSync(() => event.click())
  expect(visit).toHaveBeenCalledWith("2")
  click("All salons")
  click("North")
  click("Next day")
  expect(document.body.textContent).toContain("No matching appointments")
  click("New appointment")
  await vi.waitFor(() => expect(document.querySelector('[aria-label="Master"]')?.textContent).toBe("Bea"))
  expect(document.querySelector('[aria-label="Salon"]')?.textContent).toBe("North")
  expect(document.querySelector<HTMLInputElement>('input[type="date"]')?.value).toBe("2026-08-01")
  click("Cancel")
  click("Previous day")
  click("Clear filters")
  expect(document.querySelectorAll(".calendarEvent")).toHaveLength(2)
})

it("keeps user creation open on a rejected save", async () => {
  const close = vi.fn<() => void>()
  const create = vi
    .fn<ComponentProps<typeof CreateUserDialog>["onSubmit"]>()
    .mockRejectedValue(new Error("Already exists"))
  const fill = render(<CreateUserDialog opened pending={false} onClose={close} onSubmit={create} />)
  await fill("Name", "Example")
  await fill("Email", "test@example.com")
  click("Show Temporary password")
  await fill("Temporary password", "example-password")
  click("Create user")
  await vi.waitFor(() => expect(create).toHaveBeenCalledOnce())
  await vi.waitFor(() =>
    expect(document.querySelector('[role="dialog"] [role="alert"]')?.textContent).toBe("Already exists"),
  )
  expect(close).not.toHaveBeenCalled()
})
it("matches a document against a filtered entry beyond the first page", async () => {
  const assign = vi.fn<(id: string) => void>()
  const items = Array.from({ length: 11 }, (_, i) => ({
    id: String(i),
    date: "2026-12-22",
    counterpartyName: "Contact " + i,
    purpose: "Invoice " + i,
    amount: 1234,
    currency: "EUR",
    direction: "C",
    status: "PENDING",
    bankAccount: { id: "a", displayName: "Example", bankName: null, legalEntity: { id: "e", name: "Test" } },
  }))
  const fill = render(
    <DocumentMatchPage
      documentQuery={{
        isPending: false,
        isError: false,
        data: {
          id: "d",
          originalName: "record.pdf",
          contentType: "application/pdf",
          uploadedAt: "2026-12-22",
          bankStatementEntryId: null,
        },
      }}
      page={1}
      matchCandidatesData={items}
      matchCandidatesIsError={false}
      assignPending={false}
      onAssign={assign}
      onPageChange={() => {}}
    />,
  )
  await fill("Counterparty", "Invoice 10")
  expect(document.querySelector(".matchRow")?.textContent).toContain("Contact 10")
  expect(document.querySelector(".matchRow")?.textContent).toContain("Invoice 10")
  await fill("Amount", "12,34")
  click("Match document")
  expect(assign).toHaveBeenCalledWith("10")
})

function profileProps(): ComponentProps<typeof ProfilePage> {
  const noop = () => {}
  const done = async () => {}
  return {
    pwOpen: false,
    setPwOpen: noop,
    verifyPending: false,
    passwordPending: false,
    onVerifyEmail: noop,
    onPassword: done,
    current: { user: { name: "Test user", email: "test@example.com", emailVerified: true }, session: { id: "local" } },
    isPending: false,
    sessionsStatus: "success",
    passkeysStatus: "success",
    settingsStatus: "success",
    sessions: [],
    passkeys: [],
    preferredCurrency: "EUR",
    terminatingId: undefined,
    revokePending: false,
    updateProfilePending: false,
    onTerminatingIdChange: noop,
    onRevokeSession: done,
    onUpdateProfile: done,
    passkeyPending: false,
    onAddPasskey: done,
    revokingPasskeyId: undefined,
    onRevokePasskey: done,
    twoFactorEnabled: false,
    twoFactorPending: false,
    twoFactorSetup: null,
    onEnableTwoFactor: done,
    onVerifyTwoFactor: async () => true,
    onCloseTwoFactorSetup: noop,
  }
}
it("shows the profile before secondary queries settle without presenting empty lists", () => {
  render(<ProfilePage {...profileProps()} sessionsStatus="error" passkeysStatus="pending" settingsStatus="pending" />)
  expect(document.body.textContent).toContain("Test user")
  expect(document.body.textContent).toContain("Loading passkeys")
  expect(document.body.textContent).toContain("Could not load sessions")
  expect(document.body.textContent).not.toContain("No passkeys")
  expect(Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Edit")?.disabled).toBe(true)
})
it("opens the deferred profile editor with the current name and saved currency", async () => {
  render(<ProfilePage {...profileProps()} preferredCurrency="GBP" />)
  click("Edit")
  await vi.waitFor(() =>
    expect(document.querySelector<HTMLInputElement>('[role="dialog"] input')?.value).toBe("Test user"),
  )
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain("GBP")
})
it("renders an enrollment QR locally and requires six digits before verification", async () => {
  const verify = vi.fn<ComponentProps<typeof ProfilePage>["onVerifyTwoFactor"]>().mockResolvedValue(true)
  const fill = render(
    <ProfilePage
      {...profileProps()}
      twoFactorSetup={{ totpURI: "otpauth://totp/Fixture?secret=TESTONLY", backupCodes: ["test-backup"] }}
      onVerifyTwoFactor={verify}
    />,
  )
  click("Enable 2FA")
  await vi.waitFor(() =>
    expect(document.querySelector("[role=dialog] svg title")?.textContent).toBe("Scan with your authenticator app"),
  )
  expect(document.body.textContent).toContain("test-backup")
  await fill("Authenticator code", "1234")
  click("Verify and enable")
  expect(verify).not.toHaveBeenCalled()
  await fill("Authenticator code", "123456")
  click("Verify and enable")
  expect(verify).toHaveBeenCalledWith("123456")
})
it("blocks mismatched passwords and honors the session checkbox", async () => {
  const change = vi.fn<ComponentProps<typeof ProfilePage>["onPassword"]>().mockResolvedValue(undefined)
  const fill = render(<ProfilePage {...profileProps()} pwOpen onPassword={change} />)
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy())
  await fill("Current password", "test-current")
  await fill("New password", "test-new-password")
  await fill("Confirm password", "does-not-match")
  click("Update password")
  expect(change).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain("Passwords do not match")
  await fill("Confirm password", "test-new-password")
  flushSync(() => document.querySelector<HTMLElement>("[role=dialog] [role=checkbox]")!.click())
  click("Update password")
  expect(change).toHaveBeenCalledWith(expect.objectContaining({ password: "test-new-password", signOut: false }))
})

it("waits for confirmation before revoking the selected passkey", async () => {
  const revoke = vi.fn<(id: string) => Promise<void>>().mockResolvedValue(undefined)
  render(
    <ProfilePage
      {...profileProps()}
      passkeys={[{ id: "work", name: "Work", deviceType: "singleDevice", backedUp: false }]}
      onRevokePasskey={revoke}
    />,
  )
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  click("Revoke")
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy())
  click("Cancel")
  expect(revoke).not.toHaveBeenCalled()
  click("Revoke")
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy())
  click("Revoke passkey")
  expect(revoke).toHaveBeenCalledExactlyOnceWith("work")
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull())
})
it("compares January with December and navigates sales months", async () => {
  const change = vi.fn<(month: string) => void>()
  render(
    <DashboardPage
      selectedMonthKey="2026-01"
      transactionData={[{ currency: "EUR", months: [{ month: 1, total: 3500 }], total: 3500 }]}
      previousTransactionData={[{ currency: "EUR", months: [{ month: 12, total: 7000 }], total: 7000 }]}
      appointmentsData={undefined}
      previousAppointmentsData={undefined}
      salesData={undefined}
      previousSalesData={undefined}
      onSearchChange={change}
    />,
  )
  expect(document.querySelector(".metricRow")?.textContent).toContain("-50%")
  click("Previous month")
  expect(change).toHaveBeenLastCalledWith("2025-12")
  expect((await createAgent().act({ steps: [{ ref: "Next month", action: "press" }] })).ok).toBe(true)
  expect(change).toHaveBeenLastCalledWith("2026-02")
})
it("keeps sessions without a user agent visible and revocable", () => {
  const revoke = vi.fn<(token: string) => Promise<void>>().mockResolvedValue(undefined)
  render(
    <ProfilePage
      {...profileProps()}
      sessions={[{ id: "other", token: "test-token", userAgent: null }]}
      onRevokeSession={revoke}
    />,
  )
  expect(document.body.textContent).toContain("Unknown device")
  click("Terminate")
  expect(revoke).toHaveBeenCalledWith("test-token")
})
it("updates the selected salon with its original id and return destination", async () => {
  const update = vi.fn<ComponentProps<typeof SalonEdit>["onUpdate"]>()
  const fill = render(
    <SalonEdit
      salonId="salon"
      salon={{ id: "salon", name: "North", address: null }}
      back={{ to: "/legal-entities/$legalEntityId/salons", params: { legalEntityId: "one" } }}
      updatePending={false}
      onUpdate={update}
    />,
  )
  await fill("Address", "10 North St")
  click("Save")
  await vi.waitFor(() => expect(update).toHaveBeenCalledWith({ id: "salon", name: "North", address: "10 North St" }))
  expect(document.querySelector("a")?.getAttribute("href")).toBe("/legal-entities/$legalEntityId/salons")
})
function renderDocument(status: "assigned" | "unassigned") {
  const unassign = vi.fn<(id: string) => void>()
  const noop = () => {}
  render(
    <DocumentsPage
      page={1}
      status={status}
      deleting={null}
      onDeleting={noop}
      busy={false}
      documentsQuery={{
        isFetching: false,
        isError: false,
        data: {
          totalCount: 1,
          items: [
            {
              attachment: {
                id: "doc",
                originalName: "invoice.pdf",
                uploadedAt: new Date(),
                contentType: "application/pdf",
              },
              assignmentState: status,
              entry: null,
              legalEntity: null,
              bankAccount: null,
            },
          ],
        },
      }}
      uploadDocument={async () => {}}
      unassignPending={false}
      removePending={false}
      onUnassign={unassign}
      onRemove={noop}
      onStatusChange={noop}
      onPageChange={noop}
      exportAction={{ pending: false, onExport: noop }}
      accounts={[]}
    />,
  )
  return unassign
}

it.each(["assigned", "unassigned"] as const)(
  "separates %s file downloads from preview and row navigation",
  (status) => {
    const unassign = renderDocument(status)
    const preview = document.querySelector<HTMLAnchorElement>("tr a[target='_blank']")!
    const download = document.querySelector<HTMLAnchorElement>("tr a.attachmentDownload")!
    expect(preview.getAttribute("href")).toBe("/api/statement-attachments/preview?id=doc")
    expect(download.href).toBe(`${preview.href}&download=1`)
    expect(download.hasAttribute("download")).toBe(false)
    expect(download.target).toBe("_blank")
    expect(download.hasAttribute("data-row-action")).toBe(false)
    expect(
      createAgent()
        .snapshot()
        .some((item) => item.label === "Download invoice.pdf"),
    ).toBe(true)
    expect(touch(download, "touchstart", 580)).toBe(true)
    expect(touch(download, "touchend", 210, 10)).toBe(false)
    expect(unassign).not.toHaveBeenCalled()
  },
)

it("keeps the document match link in the return row for its attachment", () => {
  renderDocument("unassigned")
  const match = document.querySelector('a[href="/documents/$documentId/match"]')
  expect(match?.textContent).toBe("Match")
  expect(match?.closest("tr")?.dataset.returnRow).toBe("doc")
})

it("suppresses a swipe on the unassigned document match link and allows the next tap", () => {
  renderDocument("unassigned")
  const match = document.querySelector<HTMLAnchorElement>('a[href="/documents/$documentId/match"]')!
  const open = vi.fn<(event: Event) => void>((event) => event.preventDefault())
  match.addEventListener("click", open)
  expect(touch(match, "touchstart", 580)).toBe(true)
  expect(touch(match, "touchend", 210, 10)).toBe(false)
  expect(document.querySelector("[data-row-pressed]")).toBeNull()
  expect(open).not.toHaveBeenCalled()
  expect(touch(match, "touchstart", 210, 100)).toBe(true)
  expect(touch(match, "touchend", 212, 150)).toBe(true)
  match.click()
  expect(open).toHaveBeenCalledOnce()
})

it("names document actions by file and requires confirmation before unassigning", async () => {
  const unassign = renderDocument("assigned")
  const agent = createAgent()
  expect(agent.snapshot().some((item) => item.label === "Unassign invoice.pdf")).toBe(true)
  expect((await agent.act({ steps: [{ ref: "Unassign invoice.pdf", action: "press" }] })).ok).toBe(false)
  expect(unassign).not.toHaveBeenCalled()
  click("Unassign invoice.pdf")
  expect(unassign).toHaveBeenCalledWith("doc")
})

it("retains a rejected profile draft until a successful retry", async () => {
  const save = vi
    .fn<ComponentProps<typeof ProfilePage>["onUpdateProfile"]>()
    .mockRejectedValueOnce(new Error("Update unavailable"))
    .mockResolvedValue(undefined)
  const fill = render(<ProfilePage {...profileProps()} onUpdateProfile={save} />)
  click("Edit")
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy())
  await fill("Full name", "Revised name")
  click("Save changes")
  await vi.waitFor(() =>
    expect(document.querySelector('[role="dialog"] [role="alert"]')?.textContent).toBe("Update unavailable"),
  )
  expect(document.querySelector<HTMLInputElement>('[role="dialog"] input')?.value).toBe("Revised name")
  click("Save changes")
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull())
  expect(save).toHaveBeenCalledTimes(2)
})

it("offers an accessible retry when page data fails to load", async () => {
  const retry = vi.fn<() => void>()
  render(<LoadError onRetry={retry}>Could not load this page.</LoadError>)
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Could not load this page.")
  expect((await createAgent().act({ steps: [{ ref: "Try again", action: "press" }] })).ok).toBe(true)
  expect(retry).toHaveBeenCalledOnce()
})

it("waits for results before announcing an empty page", () => {
  render(
    <PageData
      resource="customers"
      queries={[{ data: undefined, isFetching: true, isError: false, refetch: async () => undefined }]}
    >
      <EmptyState>No customers yet.</EmptyState>
    </PageData>,
  )
  expect(document.body.textContent).toContain("Loading customers…")
  expect(document.body.textContent).not.toContain("No customers")
})

it("keeps cached results and retries only failed requests", async () => {
  const refetch = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  const successful = vi.fn<() => Promise<void>>()
  render(
    <PageData
      resource="sales"
      queries={[
        { data: [1], isFetching: false, isError: true, refetch },
        { data: [], isFetching: false, isError: false, refetch: successful },
      ]}
    >
      <span>Existing sale</span>
    </PageData>,
  )
  expect(document.body.textContent).toContain("Existing sale")
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Could not update sales")
  expect((await createAgent().act({ steps: [{ ref: "Try again", action: "press" }] })).ok).toBe(true)
  expect(refetch).toHaveBeenCalledOnce()
  expect(successful).not.toHaveBeenCalled()
})

it("retries each failed profile section independently by name", async () => {
  const retry = vi.fn<(section: string) => void>()
  render(
    <ProfilePage
      {...profileProps()}
      sessionsStatus="error"
      passkeysStatus="error"
      settingsStatus="error"
      onRetrySection={retry}
    />,
  )
  const agent = createAgent()
  for (const section of ["currency", "passkeys", "sessions"]) {
    expect((await agent.act({ steps: [{ ref: `Retry ${section}`, action: "press" }] })).ok).toBe(true)
    expect(retry).toHaveBeenLastCalledWith(section)
  }
  expect(retry).toHaveBeenCalledTimes(3)
})

it("offers sign-out instead of a futile retry when sessions require a recent sign-in", () => {
  const signOut = vi.fn<() => void>()
  render(<ProfilePage {...profileProps()} sessionsStatus="sign-in" onSignOut={signOut} />)
  expect(document.body.textContent).toContain("sign back in to view active sessions")
  expect(document.body.textContent).not.toContain("Retry sessions")
  expect(document.body.textContent).not.toContain("No active sessions")
  expect(signOut).not.toHaveBeenCalled()
  click("Sign out")
  expect(signOut).toHaveBeenCalledOnce()
})

it("keeps cached appointments visible and removes the retry action while updating", () => {
  render(
    <PageData
      resource="appointments"
      queries={[{ data: [1], isFetching: true, isError: true, refetch: async () => undefined }]}
    >
      <span>Existing visit</span>
    </PageData>,
  )
  expect(document.querySelector('[role="progressbar"]')?.textContent).toContain("Updating appointments")
  expect(document.body.textContent).toContain("Existing visit")
  expect(document.querySelector("button")).toBeNull()
})

it("reuses the prepared ZIP for repeated saves and releases it on month change or close", async () => {
  const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:test")
  const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})
  const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
  try {
    const request = vi.fn<() => void>()
    function Export() {
      const [downloaded, setDownloaded] = useState<Blob>()
      return (
        <BankAttachmentExport
          bankAccountId="account"
          pending={false}
          onExport={() => {
            request()
            setDownloaded(new Blob(["zip"]))
          }}
          archive={downloaded ? { name: "test.zip", blob: downloaded } : undefined}
          clearFeedback={() => setDownloaded(undefined)}
        />
      )
    }
    const fill = render(<Export />)
    click("Export attachments")
    await fill("Month", "2026-05")
    click("Download ZIP")
    expect(document.body.textContent).toContain("ZIP ready")
    expect(download).toHaveBeenCalledOnce()
    click("Save ZIP again")
    click("Save ZIP again")
    expect(download).toHaveBeenCalledTimes(3)
    expect(request).toHaveBeenCalledOnce()
    expect(revoke).not.toHaveBeenCalled()
    expect(create).toHaveBeenCalledOnce()
    await fill("Month", "2026-06")
    expect(revoke).toHaveBeenCalledWith("blob:test")
    expect(document.body.textContent).not.toContain("Save ZIP again")
    click("Download ZIP")
    click("Create a new ZIP")
    expect(request).toHaveBeenCalledTimes(3)
    click("Close")
    expect(revoke).toHaveBeenCalledTimes(3)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  } finally {
    create.mockRestore()
    revoke.mockRestore()
    download.mockRestore()
  }
})
