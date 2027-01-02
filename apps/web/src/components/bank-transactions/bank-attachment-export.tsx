import { IconDownload } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { DialogClose } from "@ui-sdk/react/dialog"
import dayjs from "dayjs"
import { useEffect, useRef, useState } from "react"

import { formatBankAccountLabel } from "@/lib/bank-account-display"
import { Entry } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-sheet"
import { Pick } from "@/routes/-components/select-field"

export type ExportAccount = { id: string; displayName: string; iban: string; legalEntityName?: string | null }
export type BankAttachmentExportProps = {
  error?: string
  archive?: { name: string; blob: Blob }
  clearFeedback?: () => void
  accounts?: ExportAccount[]
  bankAccountId?: string
  pending: boolean
  onExport: (bankAccountId: string, month: Date) => void
}
type ExportFormProps = {
  onSaveAgain?: () => void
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
  onSaveAgain,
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
  function requestExport() {
    if (canExport) onExport(bankAccountId!, month!)
  }
  return (
    <div className="opStack exportFields">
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
      {onSaveAgain && (
        <div>
          <p role="status">ZIP ready. Check Downloads or confirm the Save dialog.</p>
          <Button className="opLink" disabled={!canExport} onClick={requestExport}>
            Create a new ZIP
          </Button>
        </div>
      )}
      <footer>
        <DialogClose disabled={pending}>Close</DialogClose>
        <Button className="primary" disabled={!canExport} aria-busy={pending} onClick={onSaveAgain ?? requestExport}>
          {pending ? "Downloading…" : onSaveAgain ? "Save ZIP again" : "Download ZIP"}
        </Button>
      </footer>
    </div>
  )
}

export function BankAttachmentExport({
  error,
  archive,
  clearFeedback,
  accounts = [],
  bankAccountId,
  pending,
  onExport,
}: BankAttachmentExportProps) {
  const retry = useRef<() => void>(undefined)
  useEffect(() => {
    if (!archive) return
    const link = document.createElement("a")
    const url = URL.createObjectURL(archive.blob)
    link.href = url
    link.download = archive.name
    retry.current = () => link.click()
    link.click()
    return () => {
      retry.current = undefined
      URL.revokeObjectURL(url)
    }
  }, [archive])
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
          clearFeedback?.()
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
        onClose={() => {
          clearFeedback?.()
          setOpen(false)
        }}
        pending={pending}
      >
        <BankAttachmentExportForm
          onSaveAgain={archive ? () => retry.current?.() : undefined}
          accounts={accounts}
          bankAccountId={bankAccountId ?? pickedAccountId}
          fixedAccount={!!bankAccountId}
          month={month}
          pending={pending}
          onAccountChange={(id) => {
            clearFeedback?.()
            setPickedAccountId(id)
          }}
          onMonthChange={(value) => {
            clearFeedback?.()
            setMonth(value)
          }}
          onExport={onExport}
        />
      </Sheet>
    </>
  )
}
