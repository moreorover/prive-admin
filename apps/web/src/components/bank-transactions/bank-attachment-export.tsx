import { IconDownload } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { DialogClose } from "@ui-sdk/react/dialog"
import dayjs from "dayjs"
import { useState } from "react"

import { formatBankAccountLabel } from "@/lib/bank-account-display"
import { Entry } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-sheet"
import { Pick } from "@/routes/-components/select-field"

export type ExportAccount = { id: string; displayName: string; iban: string; legalEntityName?: string | null }
export type BankAttachmentExportProps = {
  error?: string
  clearError?: () => void
  accounts?: ExportAccount[]
  bankAccountId?: string
  pending: boolean
  onExport: (bankAccountId: string, month: Date) => void
}
type ExportFormProps = {
  accounts: ExportAccount[]
  bankAccountId: string | null
  fixedAccount: boolean
  month: Date | null
  pending: boolean
  onAccountChange: (id: string | null) => void
  onMonthChange: (month: Date | null) => void
  onExport: (bankAccountId: string, month: Date) => void
}
export function BankAttachmentExportForm({
  accounts,
  bankAccountId,
  fixedAccount,
  month,
  pending,
  onAccountChange,
  onMonthChange,
  onExport,
}: ExportFormProps) {
  const canExport =
    !!bankAccountId &&
    !!month &&
    !Number.isNaN(month.getTime()) &&
    !pending &&
    (fixedAccount || accounts.some((account) => account.id === bankAccountId))
  return (
    <div className="opStack">
      {!fixedAccount && (
        <Pick
          label="Bank account"
          placeholder="Select an account"
          data={accounts.map((account) => ({
            value: account.id,
            label: formatBankAccountLabel({
              displayName: account.displayName,
              iban: account.iban,
              legalEntityName: account.legalEntityName,
            }),
          }))}
          value={bankAccountId}
          onChange={onAccountChange}
          disabled={pending}
          searchable
        />
      )}
      <Entry
        type="month"
        error={!month ? "Choose a month." : undefined}
        label="Month"
        value={month ? dayjs(month).format("YYYY-MM") : ""}
        onChange={(v) => onMonthChange(v ? new Date(v + "-01T00:00:00") : null)}
        disabled={pending}
      />
      <footer>
        <DialogClose disabled={pending}>Cancel</DialogClose>
        <Button
          className="primary"
          disabled={!canExport}
          aria-busy={pending}
          onClick={() => {
            if (canExport) onExport(bankAccountId!, month!)
          }}
        >
          {pending ? "Downloading…" : "Download zip"}
        </Button>
      </footer>
    </div>
  )
}

export function BankAttachmentExport({
  error,
  clearError,
  accounts = [],
  bankAccountId,
  pending,
  onExport,
}: BankAttachmentExportProps) {
  const [pickedAccountId, setPickedAccountId] = useState<string | null>(null)
  const [month, setMonth] = useState<Date | null>(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        aria-label="Export attachments"
        onClick={() => {
          clearError?.()
          setOpen(true)
        }}
      >
        <IconDownload size={16} />
        <span>
          Export<span className="exportSubject"> attachments</span>
        </span>
      </Button>
      <Sheet
        error={error}
        title="Download attachments as ZIP"
        opened={open}
        onClose={() => setOpen(false)}
        pending={pending}
      >
        <BankAttachmentExportForm
          accounts={accounts}
          bankAccountId={bankAccountId ?? pickedAccountId}
          fixedAccount={!!bankAccountId}
          month={month}
          pending={pending}
          onAccountChange={setPickedAccountId}
          onMonthChange={setMonth}
          onExport={onExport}
        />
      </Sheet>
    </>
  )
}
