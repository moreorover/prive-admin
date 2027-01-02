import { Button } from "@ui-sdk/react/button"
import { FileInput, FileInputDropzone, FileInputTrigger } from "@ui-sdk/react/file-input"
import { useState } from "react"

import type { BankTransactionImportProps } from "@/components/bank-transactions/types"
import type { StatementEntry } from "@/components/bank-transactions/types"

import { AttachmentDownload } from "@/components/attachment-download"
import { attachmentPreviewUrl } from "@/components/attachment-preview"
import { formatBankAccountLabel } from "@/lib/bank-account-display"

import type { Review } from "./transaction-rows"

import "./transaction-files.css"
import { Choice } from "../../-components/desk-choice"
import { Editor, ConfirmDelete } from "../customers/-components/customer-dialogs"
import { TransactionAmount } from "./transaction-amount"

function ImportSummary({ preview, importResult }: Pick<BankTransactionImportProps, "preview" | "importResult">) {
  const result = importResult ?? preview
  return (
    <>
      {result && (
        <div role="status">
          {preview && <strong>{preview.account.legalEntity.name}</strong>}
          <p>{formatBankAccountLabel({ iban: result.accountIban, displayName: preview?.account.displayName })}</p>
          <dl>
            {[
              ["CSV rows", result.total],
              [importResult ? "Imported" : "New entries", result.inserted],
              ["Duplicates", result.skipped],
            ].map(([label, n]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
          {result.inserted === 0 && (
            <p>{result.total ? "All transactions are already on file." : "No transactions found in this statement."}</p>
          )}
        </div>
      )}
    </>
  )
}

function ImportActions({
  file,
  preview,
  error,
  onPreview,
  previewPending,
  onImport,
  importPending,
  importResult,
  onCancel,
}: Omit<BankTransactionImportProps, "onFileChange">) {
  return (
    <footer>
      <Button disabled={importPending} onClick={onCancel}>
        {importResult || preview?.inserted === 0 ? "Close" : "Cancel"}
      </Button>
      {file && !preview && error && onPreview && (
        <Button disabled={previewPending || importPending} onClick={onPreview}>
          Retry preview
        </Button>
      )}
      {file && preview && preview.inserted > 0 && (
        <Button
          className="primary"
          aria-busy={importPending}
          data-agent-confirm="Import bank statement"
          disabled={importPending || previewPending}
          onClick={onImport}
        >
          {importPending ? "Importing…" : "Confirm import"}
        </Button>
      )}
    </footer>
  )
}

export function StatementImport(props: BankTransactionImportProps) {
  const { file, onFileChange, importPending, importResult, onCancel, preview, previewPending, error, setupHref } = props
  const [invalid, setInvalid] = useState(false)
  return (
    <Editor
      title={importResult ? "Import complete" : "Import bank statement"}
      description={
        importResult
          ? "Existing transactions were left unchanged."
          : "Choose an SEB or Swedbank CSV and review the destination account before importing."
      }
      pending={importPending}
      close={() => onCancel?.()}
      error={invalid ? "Select a CSV file." : (error ?? undefined)}
    >
      <div className="bankFiles">
        {!importResult && (
          <FileInput
            name="statement"
            accept=".csv,text/csv"
            value={file ? [file] : []}
            disabled={importPending}
            onValueChange={(files) => {
              setInvalid(false)
              onFileChange(files[0] ?? null)
            }}
            onReject={() => {
              setInvalid(true)
              onFileChange(null)
            }}
          >
            <FileInputDropzone>
              <FileInputTrigger>{file ? "Change CSV" : "Choose CSV"}</FileInputTrigger>
              <span>{file?.name ?? "or drop a CSV here"}</span>
            </FileInputDropzone>
          </FileInput>
        )}
        {previewPending && <span role="status">Reading statement…</span>}
        {error && setupHref && (
          <Button render={<a aria-label="Manage bank accounts" href={setupHref} />}>Manage bank accounts</Button>
        )}
        <ImportSummary preview={preview} importResult={importResult} />
      </div>
      <ImportActions {...props} />
    </Editor>
  )
}

export function TransactionFiles({ entry, review: r }: { entry: StatementEntry; review: Review }) {
  const busy = r.assignPending || r.removePending || r.unassignPending || !!r.uploadingAttachmentEntryId
  const deleting = r.attachments.find((a) => a.id === r.deleting)
  const close = () => r.onOpenAttachmentEntryChange(null)
  return (
    <Editor
      title="Transaction details"
      closeLabel="Close transaction details"
      description={entry.date + " · " + (entry.isInternal ? "Internal" : "External")}
      pending={busy}
      error={deleting ? undefined : r.attachmentError}
      close={close}
    >
      <div className="bankFiles">
        <div className="statementSummary">
          <strong>{entry.counterpartyName || "Bank transaction"}</strong>
          <TransactionAmount entry={entry} />
        </div>
        <dl className="statementFacts">
          {[
            ["Purpose", entry.purpose],
            ["Entity", entry.bankAccount?.legalEntity?.name],
            ["Account", formatBankAccountLabel(entry.bankAccount ?? {})],
            ["Reference", entry.externalRef],
            ["Document no.", entry.docNumber],
            ["Other bank", entry.counterpartyBank],
            ["Other IBAN", entry.counterpartyIban],
          ].map(
            ([label, value]) =>
              value && (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
        </dl>
        <h3>Documents</h3>
        {r.attachmentsLoading ? (
          <span role="status">Loading files…</span>
        ) : (
          !r.attachments.length && !r.attachmentError && <span>No files attached</span>
        )}
        {r.attachments.map((a) => (
          <div className="attached" key={a.id}>
            <a className="attachmentPreview" href={attachmentPreviewUrl(a)} target="_blank" rel="noopener noreferrer">
              {a.originalName}
            </a>
            <AttachmentDownload file={a} />
            <Button disabled={busy} aria-label={"Unassign " + a.originalName} onClick={() => r.onUnassign(a.id)}>
              Unassign
            </Button>
            <Button
              className="removeFile"
              disabled={busy}
              aria-label={"Delete " + a.originalName}
              onClick={() => r.onDeleting(a.id)}
            >
              Delete
            </Button>
          </div>
        ))}
        {!busy && r.unassignedAttachments.length > 0 && (
          <Choice
            label="Assign existing file"
            options={r.unassignedAttachments.map((a) => ({ id: a.id, name: a.originalName }))}
            placeholder="Assign existing file"
            change={(a) => r.onAssign(a.id, entry.id)}
          />
        )}
        <FileInput
          name="attachment"
          value={[]}
          disabled={busy}
          onValueChange={([file]) => {
            if (file) void r.onUpload(file, entry.id)
          }}
        >
          <FileInputDropzone>
            <FileInputTrigger>{r.uploadingAttachmentEntryId ? "Uploading…" : "Upload file"}</FileInputTrigger>
            <span>or drop a file here</span>
          </FileInputDropzone>
        </FileInput>
      </div>
      <footer>
        <Button onClick={close} disabled={busy}>
          Close
        </Button>
      </footer>
      {deleting && (
        <ConfirmDelete
          title="Delete attachment"
          description={"Permanently delete " + deleting.originalName + "? To keep the file, unassign it instead."}
          pending={r.removePending}
          error={r.attachmentError}
          close={() => r.onDeleting(null)}
          remove={() => r.onRemove(deleting.id)}
        />
      )}
    </Editor>
  )
}
