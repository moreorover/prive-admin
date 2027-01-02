// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vite-plus/test"

import { touch } from "@/lib/test-touch"

import { bankTransactionsQueryOptions, type BankTransactionsSearch } from "../-data/bank-transactions-data"
import { StatementImport, TransactionFiles } from "./transaction-files"
import { TransactionFilters } from "./transaction-filters"
import { entry, reviewProps } from "./transaction-fixtures"
import { TransactionRows } from "./transaction-rows"

let cleanup: () => void
function render(element: ReactNode) {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  cleanup = () => {
    root.unmount()
    host.remove()
  }
  flushSync(() => root.render(element))
}
afterEach(() => cleanup?.())
function click(label: string) {
  const button = Array.from(document.querySelectorAll<HTMLElement>("button,[role=menuitem]")).find(
    (el) => (el.getAttribute("aria-label") ?? el.textContent.trim()) === label,
  )
  expect(button).toBeDefined()
  flushSync(() => button!.click())
}
it("keeps the review queue when clearing search and transaction filters", async () => {
  const agent = createAgent()
  let current: BankTransactionsSearch = { page: 1, internal: "internal" }
  function Filters() {
    const [values, set] = useState(current)
    return (
      <TransactionFilters
        values={values}
        options={{ accounts: [], entities: [] }}
        onChange={(patch) => {
          current = { ...values, ...patch }
          set(current)
        }}
      />
    )
  }
  render(<Filters />)
  expect(
    (await agent.act({ steps: [{ ref: "Search transactions", action: "setValue", args: ["invoice 1"] }] })).ok,
  ).toBe(true)
  click("All dates")
  expect(document.querySelector('[data-slot="collapsible-trigger"]')?.getAttribute("aria-expanded")).toBe("true")
  expect((await agent.act({ steps: [{ ref: "From", action: "setValue", args: ["2026-07-01"] }] })).ok).toBe(true)
  expect(current.from).toBe("2026-07-01")
  expect((await agent.act({ steps: [{ ref: "To", action: "setValue", args: ["2026-06-30"] }] })).ok).toBe(true)
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("end date")
  click("Reset dates")
  expect(document.querySelector('[role="alert"]')).toBeNull()
  expect(current.from).toBeUndefined()
  click("Ignored")
  expect(bankTransactionsQueryOptions(current).queryKey[1]).toMatchObject({
    input: { status: "IGNORED", query: "invoice 1", isInternal: true },
  })
  click("Clear filters")
  expect(current.q).toBeUndefined()
  expect(current.internal).toBeUndefined()
  expect(current.ignored).toBe(true)
})
it.each([
  ["Main", "Main"],
  ["LT1234567890", "Account"],
])("identifies the selected account %s and its final digits without repeating the IBAN", (displayName, label) => {
  render(
    <TransactionFilters
      values={{ page: 1, bankAccountIds: ["a"], from: "2026-12-01", to: "2026-12-07" }}
      options={{ entities: [], accounts: [{ id: "a", legalEntityId: "e", displayName, iban: "LT1234567890" }] }}
      onChange={() => {}}
    />,
  )
  const trigger = document.querySelector('[aria-label="Bank accounts"]')
  expect(trigger?.textContent).toContain(label)
  expect(trigger?.textContent).toContain("7890")
  expect(trigger?.textContent).not.toContain("LT1234567890")
  expect(trigger?.getAttribute("title")).toContain("LT1234567890")
  const labels = createAgent()
    .snapshot()
    .map((item) => item.label)
  expect(labels).toContain("Bank accounts")
  expect(labels).toContain("1–7 Dec 2026")
})

it.each(["Ignore", "Mark as internal", "Restore to pending"])("routes %s to the correct entry", (label) => {
  const review = reviewProps()
  render(
    <TransactionRows
      {...review}
      entries={[{ ...entry, status: label.startsWith("Restore") ? "IGNORED" : "PENDING" }]}
      undoPending={false}
    />,
  )
  click("2 files for transaction 1")
  expect(review.onOpenAttachmentEntryChange).toHaveBeenCalledWith(entry.id)
  click("Actions for transaction 1")
  click(label)
  expect(review.onOpenAttachmentEntryChange).toHaveBeenCalledTimes(1)
  const handler =
    label === "Ignore" ? review.onIgnore : label === "Mark as internal" ? review.onSetInternal : review.onUndo
  expect(handler.mock.calls).toEqual(label === "Mark as internal" ? [[entry.id, true]] : [[entry.id]])
})

it.each([".ledgerAccount", ".ledgerParty strong", ".ledgerDocs svg", ".ledgerMenu svg"])(
  "allows scrolling from %s without activating the transaction or its controls",
  (selector) => {
    const review = reviewProps()
    render(<TransactionRows {...review} entries={[entry]} />)
    const target = document.querySelector(selector)!
    const pressed = () => document.querySelector("[data-row-pressed]")

    expect(touch(target, "touchstart", 711)).toBe(true)
    expect(pressed()).not.toBeNull()
    expect(touch(target, "touchmove", 390)).toBe(true)
    expect(pressed()).toBeNull()
    expect(touch(target, "touchend", 390, 40, false)).toBe(true)

    // Chrome touch emulation sometimes skips touchmove on a fast drag.
    expect(touch(target, "touchstart", 130)).toBe(true)
    expect(touch(target, "touchend", 420)).toBe(false)
    expect(pressed()).toBeNull()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(review.onOpenAttachmentEntryChange).not.toHaveBeenCalled()
    expect(review.onSetInternal).not.toHaveBeenCalled()
    expect(review.onIgnore).not.toHaveBeenCalled()
    expect(review.onUndo).not.toHaveBeenCalled()

    expect(touch(target, "touchstart", 420)).toBe(true)
    expect(touch(target, "touchend", 422)).toBe(true)
    flushSync(() => target.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })))
    const opensMenu = selector === ".ledgerMenu svg"
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(opensMenu ? 1 : 0)
    expect(review.onOpenAttachmentEntryChange.mock.calls).toEqual(opensMenu ? [] : [[entry.id]])
  },
)

it("opens one review per click on the amount, counterparty or document action", () => {
  const review = reviewProps()
  render(<TransactionRows {...review} entries={[{ ...entry, id: "debit", direction: "D" }]} />)
  expect(document.querySelector(".transactionAmount")?.textContent).toBe("−€123.45 EUR")
  flushSync(() => document.querySelector<HTMLElement>(".transactionAmount")!.click())
  flushSync(() => document.querySelector<HTMLButtonElement>(".ledgerParty button")!.click())
  click("Attach document to transaction 1")
  expect(review.onOpenAttachmentEntryChange.mock.calls).toEqual([["debit"], ["debit"], ["debit"]])
})

it("shows the amount, purpose and bank reference alongside file actions", () => {
  const review = reviewProps()
  render(<TransactionFiles entry={entry} review={review} />)
  const summary = document.querySelector(".statementSummary")
  expect(summary?.textContent).toContain("+€123.45 EUR")
  expect(summary?.textContent).toContain(entry.counterpartyName)
  expect(document.querySelector(".statementFacts")?.textContent).toContain(entry.externalRef)
  expect(document.querySelector(".statementFacts")?.textContent).toContain(entry.purpose)
  click("Close transaction details")
  expect(review.onOpenAttachmentEntryChange).toHaveBeenCalledWith(null)
})

it("distinguishes unassign from confirmed attachment deletion", () => {
  const review = reviewProps()
  function Files() {
    const [deleting, onDeleting] = useState<string | null>(null)
    return (
      <TransactionFiles
        entry={entry}
        review={{
          ...review,
          deleting,
          onDeleting,
          attachments: [{ id: "f", originalName: "receipt.pdf", contentType: "application/pdf" }],
        }}
      />
    )
  }
  render(<Files />)
  click("Unassign receipt.pdf")
  expect(review.onUnassign).toHaveBeenCalledWith("f")
  const details = document.querySelector('[data-slot="dialog-content"]')
  expect(details).toBeTruthy()
  click("Delete receipt.pdf")
  expect(details?.isConnected).toBe(true)
  expect(review.onRemove).not.toHaveBeenCalled()
  click("Cancel")
  expect(document.querySelector('[data-slot="dialog-content"]')).toBe(details)
  expect(review.onRemove).not.toHaveBeenCalled()
  click("Delete receipt.pdf")
  click("Delete")
  expect(review.onRemove).toHaveBeenCalledWith("f")
})
it("shows the reviewed account and duplicate count before committing", () => {
  const onImport = vi.fn<() => void>()
  render(
    <StatementImport
      file={new File(["csv"], "statement.csv")}
      preview={{ accountIban: "LT123", account: entry.bankAccount, total: 30, inserted: 23, skipped: 7 }}
      importResult={null}
      onImport={onImport}
      importPending={false}
      onFileChange={() => {}}
    />,
  )
  expect(document.body.textContent).toContain("First company")
  expect(document.body.textContent).toContain("Duplicates7")
  expect(onImport).not.toHaveBeenCalled()
  click("Confirm import")
  expect(onImport).toHaveBeenCalledOnce()
})

it("keeps the transaction row keyboard target and secondary actions separately focusable", async () => {
  const review = reviewProps()
  render(<TransactionRows {...review} entries={[entry]} />)
  const row = document.querySelector<HTMLElement>("[data-clickable-row]")!
  expect(row.tabIndex).toBe(-1)
  const controls = Array.from(row.querySelectorAll("button"))
  expect(controls.map((control) => control.tabIndex)).toEqual([0, 0, 0])
  expect(row.querySelector("[data-row-action]")).toBe(controls[0])
  const primary = controls[0]!
  primary.focus()
  expect(document.activeElement).toBe(primary)
  primary.click()
  expect(review.onOpenAttachmentEntryChange.mock.calls).toEqual([[entry.id]])
  const agent = createAgent()
  expect((await agent.act({ steps: [{ ref: "Actions for transaction 1", action: "press" }] })).ok).toBe(true)
  expect(review.onOpenAttachmentEntryChange).toHaveBeenCalledOnce()
})

it("moves between transaction reviews without opening one or taking over the secondary menu", async () => {
  const review = reviewProps()
  render(<TransactionRows {...review} entries={[entry, { ...entry, id: "another" }]} />)
  const [first, second] = document.querySelectorAll<HTMLButtonElement>("[data-row-action]")
  const row = second!.closest("tr")!
  const scroll = vi.spyOn(row, "scrollIntoView")
  const press = (key: string) =>
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
  first!.focus()
  expect(press("ArrowDown")).toBe(false)
  expect(document.activeElement).toBe(second)
  expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" })
  press("ArrowDown")
  expect(document.activeElement).toBe(second)
  press("ArrowUp")
  expect(document.activeElement).toBe(first)
  const trigger = row.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!
  trigger.focus()
  flushSync(() => {
    press("ArrowDown")
  })
  await vi.waitFor(() => expect(document.querySelector('[role="menu"]')).toBeTruthy())
  expect(review.onOpenAttachmentEntryChange).not.toHaveBeenCalled()
  expect(review.onIgnore).not.toHaveBeenCalled()
  expect(review.onSetInternal).not.toHaveBeenCalled()
})

it("passes the selected file to the open transaction and names the upload trigger", () => {
  const review = reviewProps()
  render(<TransactionFiles entry={entry} review={review} />)
  expect(
    createAgent()
      .snapshot()
      .some((item) => item.label === "Upload file"),
  ).toBe(true)
  const picker = document.querySelector<HTMLInputElement>('input[type="file"]')!
  const pdf = new File(["receipt"], "receipt.pdf", { type: "application/pdf" })
  const files = new DataTransfer()
  files.items.add(pdf)
  picker.files = files.files
  flushSync(() => picker.dispatchEvent(new Event("change", { bubbles: true })))
  expect(review.onUpload).toHaveBeenCalledExactlyOnceWith(pdf, entry.id)
})

it.each([
  [0, "No transactions found in this statement."],
  [2, "All transactions are already on file."],
] as const)("allows replacing a statement with %i rows and nothing to import", (total, message) => {
  const onFileChange = vi.fn<(file: File | null) => void>()
  const onCancel = vi.fn<() => void>()
  render(
    <StatementImport
      file={new File(["csv"], "first.csv", { type: "text/csv" })}
      preview={{ accountIban: "LT123", account: entry.bankAccount, total, inserted: 0, skipped: total }}
      importResult={null}
      onImport={vi.fn<() => void>()}
      importPending={false}
      onFileChange={onFileChange}
      onCancel={onCancel}
    />,
  )
  expect(document.body.textContent).toContain(message)
  const labels = createAgent()
    .snapshot()
    .map((item) => item.label)
  expect(labels).toContain("Change CSV")
  expect(labels).not.toContain("Confirm import")
  const picker = document.querySelector<HTMLInputElement>('input[type="file"]')!
  const files = new DataTransfer()
  const next = new File(["csv"], "replacement.csv", { type: "text/csv" })
  files.items.add(next)
  picker.files = files.files
  flushSync(() => picker.dispatchEvent(new Event("change", { bubbles: true })))
  expect(onFileChange).toHaveBeenCalledExactlyOnceWith(next)
  click("Close")
  expect(onCancel).toHaveBeenCalledOnce()
})
