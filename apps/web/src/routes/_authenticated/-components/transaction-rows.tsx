import { IconDots, IconPaperclip } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Menu, MenuTrigger, MenuContent, MenuItem } from "@ui-sdk/react/menu"
import { Suspense } from "react"

import type { StatementEntry } from "@/components/bank-transactions/types"

import Loader from "@/components/loader"
import { formatBankAccountLabel } from "@/lib/bank-account-display"
import { formatMinor, type Currency } from "@/lib/currency"

import type { BankTransactionsPage } from "./bank-transactions-page"

import { TransactionFiles } from "./transaction-dialogs"

export type Review = Parameters<typeof BankTransactionsPage>[0]["review"]
export function TransactionRows({ entries, ...review }: Review & { entries: StatementEntry[] }) {
  const active = entries.find((e) => e.id === review.openAttachmentEntryId)
  return (
    <>
      <table aria-label="Bank transactions">
        <thead>
          <tr>
            <th>Date</th>
            <th>Counterparty / Purpose</th>
            <th>Entity / Account</th>
            <th>Type</th>
            <th>Amount</th>
            <th>Files</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => {
            const files = review.attachmentCounts?.[entry.id] ?? 0
            const credit = entry.direction === "C"
            const account = entry.bankAccount
            return (
              <tr key={entry.id}>
                <td>
                  <time>{entry.date}</time>
                </td>
                <td>
                  <strong>{entry.counterpartyName || "—"}</strong>
                  <small>{entry.purpose || "—"}</small>
                </td>
                <td>
                  {account?.legalEntity?.name ?? "—"}
                  <small>{formatBankAccountLabel(account ?? {}) || "—"}</small>
                </td>
                <td>
                  <span className={entry.isInternal ? "internal" : "external"}>
                    {entry.isInternal ? "Internal" : "External"}
                  </span>
                </td>
                <td className={credit ? "credit" : "debit"}>
                  {credit ? "+" : "−"}
                  {formatMinor(entry.amount, entry.currency as Currency)} {entry.currency}
                </td>
                <td>
                  <Button
                    aria-label={files + (files === 1 ? " file" : " files") + " for transaction " + (i + 1)}
                    onClick={() => review.onOpenAttachmentEntryChange(entry.id)}
                  >
                    <IconPaperclip size={15} />
                    {files}
                  </Button>
                </td>
                <td>
                  <Menu>
                    <MenuTrigger aria-label={"Actions for transaction " + (i + 1)}>
                      <IconDots size={17} />
                    </MenuTrigger>
                    <MenuContent align="end" sideOffset={4}>
                      <MenuItem
                        value="internal"
                        disabled={review.internalPending}
                        onSelect={() => review.onSetInternal(entry.id, !entry.isInternal)}
                      >
                        {entry.isInternal ? "Unmark internal" : "Mark as internal"}
                      </MenuItem>
                      {entry.status === "PENDING" ? (
                        <MenuItem
                          value="ignore"
                          disabled={review.ignorePending}
                          onSelect={() => review.onIgnore(entry.id)}
                        >
                          Ignore
                        </MenuItem>
                      ) : (
                        <MenuItem value="undo" disabled={review.undoPending} onSelect={() => review.onUndo(entry.id)}>
                          Undo ({entry.status})
                        </MenuItem>
                      )}
                    </MenuContent>
                  </Menu>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {active && (
        <Suspense fallback={<Loader />}>
          <TransactionFiles entry={active} review={review} />
        </Suspense>
      )}
    </>
  )
}
