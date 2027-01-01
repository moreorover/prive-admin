import type { AttachmentPreview } from "@/components/attachment-preview"

export type StatementEntry = {
  id: string
  date: string
  amount: number
  currency: string
  direction: string
  counterpartyName: string | null
  counterpartyBank?: string | null
  counterpartyIban?: string | null
  externalRef?: string
  docNumber?: string | null
  purpose: string | null
  status: string
  isInternal: boolean
  bankAccount?: {
    displayName: string | null
    iban?: string | null
    legalEntity?: { name: string } | null
  } | null
}

export type TransactionReview = {
  attachmentCounts: Record<string, number> | undefined
  attachments: AttachmentPreview[]
  attachmentsLoading: boolean
  unassignedAttachments: AttachmentPreview[]
  openAttachmentEntryId: string | null
  uploadingAttachmentEntryId: string | null
  assignPending: boolean
  removePending: boolean
  unassignPending: boolean
  ignorePending: boolean
  undoPending: boolean
  internalPending: boolean
  onOpenAttachmentEntryChange: (entryId: string | null) => void
  onAssign: (id: string, entryId: string) => void
  onRemove: (id: string) => void
  onUnassign: (id: string) => void
  onUpload: (file: File, entryId: string) => Promise<void>
  onIgnore: (id: string) => void
  onUndo: (id: string) => void
  onSetInternal: (id: string, isInternal: boolean) => void
}

export type BankStatementImportResult = {
  accountIban: string
  total: number
  inserted: number
  skipped: number
}

export type BankStatementImportPreview = BankStatementImportResult & {
  account: { id: string; displayName: string; legalEntity: { id: string; name: string } }
}

export type BankTransactionImportProps = {
  opened?: boolean
  file: File | null
  onFileChange: (file: File | null) => void
  onImport: () => void
  importPending: boolean
  importResult: BankStatementImportResult | null
  onCancel?: () => void
  onPreview?: () => void
  preview?: BankStatementImportPreview | null
  previewPending?: boolean
  error?: string | null
  setupHref?: string
}
