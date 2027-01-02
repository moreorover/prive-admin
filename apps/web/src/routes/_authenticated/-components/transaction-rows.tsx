import { IconDots, IconPaperclip, IconFileDescription } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Menu, MenuTrigger, MenuContent, MenuItem } from "@ui-sdk/react/menu"
import dayjs from "dayjs"
import { Suspense } from "react"

import type { StatementEntry } from "@/components/bank-transactions/types"

import Loader from "@/components/loader"
import { formatBankAccountLabel } from "@/lib/bank-account-display"
import { clickableRow } from "@/lib/clickable-row"

import type { BankTransactionsPage } from "./bank-transactions-page"

import { TransactionAmount } from "./transaction-amount"
import { TransactionFiles } from "./transaction-dialogs"

export type Review = Parameters<typeof BankTransactionsPage>[0]["review"]
type RowProps = { entry: StatementEntry; position: number; review: Review }

export function TransactionRows({ entries, ...review }: Review & { entries: StatementEntry[] }) {
  const active = entries.find((e) => e.id === review.openAttachmentEntryId)
  return (
    <>
      <table className="ledger" aria-label="Bank transactions">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Counterparty</th>
            <th scope="col">Account</th>
            <th scope="col">Type</th>
            <th scope="col">Amount</th>
            <th scope="col">Documents</th>
            <th scope="col" aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <EntryRow key={entry.id} entry={entry} position={i + 1} review={review} />
          ))}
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

function EntryRow({ entry, position, review }: RowProps) {
  const account = entry.bankAccount
  const files = review.attachmentCounts?.[entry.id] ?? 0
  const open = () => review.onOpenAttachmentEntryChange(entry.id)
  const date = dayjs(entry.date)
  const counterparty = entry.counterpartyName || entry.purpose || "Transaction details"
  return (
    <tr {...clickableRow} data-active={review.openAttachmentEntryId === entry.id}>
      <td className="ledgerDate">
        <time dateTime={entry.date}>
          {date.format("D MMM")} <small>{date.format("YYYY")}</small>
        </time>
      </td>
      <td className="ledgerParty">
        <Button data-row-action="" aria-haspopup="dialog" onClick={open}>
          <strong>{counterparty}</strong>
          {entry.counterpartyName && entry.purpose && <small>{entry.purpose}</small>}
        </Button>
      </td>
      <td className="ledgerAccount">
        <span>{account?.legalEntity?.name ?? "—"}</span>
        <small>{formatBankAccountLabel(account ?? {}) || "—"}</small>
      </td>
      <td className="ledgerKind">
        <span data-internal={entry.isInternal}>{entry.isInternal ? "Internal" : "External"}</span>
      </td>
      <td className="ledgerSum">
        <TransactionAmount entry={entry} />
      </td>
      <td className="ledgerDocs">
        <Button
          aria-label={
            files
              ? files + (files === 1 ? " file" : " files") + " for transaction " + position
              : "Attach document to transaction " + position
          }
          aria-haspopup="dialog"
          onClick={open}
        >
          {files ? (
            <>
              <IconFileDescription size={15} />
              {files} {files === 1 ? "file" : "files"}
            </>
          ) : (
            <>
              <IconPaperclip size={15} />
              Attach
            </>
          )}
        </Button>
      </td>
      <td className="ledgerMenu">
        <EntryMenu entry={entry} position={position} review={review} />
      </td>
    </tr>
  )
}

function EntryMenu({ entry, position, review }: RowProps) {
  return (
    <Menu>
      <MenuTrigger aria-label={"Actions for transaction " + position}>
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
          <MenuItem value="ignore" disabled={review.ignorePending} onSelect={() => review.onIgnore(entry.id)}>
            Ignore
          </MenuItem>
        ) : (
          <MenuItem value="undo" disabled={review.undoPending} onSelect={() => review.onUndo(entry.id)}>
            Restore to pending
          </MenuItem>
        )}
      </MenuContent>
    </Menu>
  )
}
