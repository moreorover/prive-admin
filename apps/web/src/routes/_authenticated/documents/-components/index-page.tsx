import { IconLinkOff, IconTrash, IconUpload } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { FileInputTrigger, FileInput } from "@ui-sdk/react/file-input"
import { useState } from "react"

import { AttachmentDownload } from "@/components/attachment-download"
import { attachmentPreviewUrl } from "@/components/attachment-preview"
import {
  BankAttachmentExport,
  type BankAttachmentExportProps,
  type ExportAccount,
} from "@/components/bank-transactions/bank-attachment-export"
import { Results, EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { type Currency, formatMinor } from "@/lib/currency"
import { HeadingBar, Toolbar } from "@/routes/-components/console-layout"
import { PageNumbers } from "@/routes/-components/page-numbers"
import { Switcher } from "@/routes/-components/switcher"

import { type DocumentStatus, PAGE_SIZE } from "../-data/index-data"
import { ConfirmDelete } from "../../customers/-components/customer-dialogs"

type DocumentsQueryResult = {
  data: DocumentsData | undefined
  isFetching: boolean
  isError: boolean
}
type DocumentsData = {
  items: Parameters<typeof DocumentsTable>[0]["documents"]
  totalCount: number
}

function DocumentUpload({ busy, upload }: { busy: boolean; upload: (file: File) => Promise<void> }) {
  return (
    <FileInput
      disabled={busy}
      name="document"
      value={[]}
      onValueChange={([file]) => {
        if (file) void upload(file)
      }}
    >
      <FileInputTrigger className="primary" aria-label={busy ? "Uploading…" : "Upload document"}>
        <IconUpload size={16} />
        {busy ? "Uploading…" : "Upload"}
      </FileInputTrigger>
    </FileInput>
  )
}

export function DocumentsPage({
  deleting,
  onDeleting,
  removeError,
  busy,
  status,
  page,
  documentsQuery,
  onRetry,
  uploadDocument,
  unassignPending,
  removePending,
  onUnassign,
  onRemove,
  onStatusChange,
  onPageChange,
  exportAction,
  accounts,
}: {
  busy: boolean
  deleting: string | null
  onDeleting: (id: string | null) => void
  removeError?: string
  status: DocumentStatus
  page: number
  documentsQuery: DocumentsQueryResult
  onRetry?: () => void
  uploadDocument: (file: File) => Promise<unknown>
  unassignPending: boolean
  removePending: boolean
  onUnassign: (id: string) => void
  onRemove: (id: string) => void
  onStatusChange: (status: DocumentStatus) => void
  onPageChange: (page: number) => void
  exportAction: Pick<BankAttachmentExportProps, "pending" | "onExport" | "error" | "clearFeedback" | "archive">
  accounts: ExportAccount[]
}) {
  const [fileInputKey, setFileInputKey] = useState(0)
  const documents = documentsQuery.data?.items ?? []
  const totalCount = documentsQuery.data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  const upload = async (file: File) => {
    await uploadDocument(file)
    setFileInputKey((key) => key + 1)
  }

  return (
    <div className="opScreen">
      {deleting && (
        <ConfirmDelete
          title="Delete document"
          description={
            "Permanently remove " +
            (documents.find((d) => d.attachment.id === deleting)?.attachment.originalName ?? "this document") +
            "?"
          }
          pending={removePending}
          close={() => onDeleting(null)}
          remove={() => onRemove(deleting)}
          error={removeError}
        />
      )}
      <HeadingBar
        title="Documents"
        count={documentsQuery.data ? `${totalCount} document${totalCount === 1 ? "" : "s"}` : undefined}
        actions={
          <div className="opRow documentActions">
            <BankAttachmentExport {...exportAction} accounts={accounts} />
            <DocumentUpload key={fileInputKey} busy={busy} upload={upload} />
          </div>
        }
      />

      <Toolbar>
        <Switcher
          value={status}
          data={[
            { label: "Unassigned", value: "unassigned" },
            { label: "Assigned", value: "assigned" },
            { label: "All", value: "all" },
          ]}
          onChange={(value) => onStatusChange(value as DocumentStatus)}
          label="Document assignment"
        />
      </Toolbar>

      <div className="opResults">
        <Results
          resource="documents"
          ready={!!documentsQuery.data}
          failed={documentsQuery.isError}
          updating={documentsQuery.isFetching}
          onRetry={onRetry}
        >
          {documents.length > 0 ? (
            <div className="opTable">
              <DocumentsTable
                documents={documents}
                unassignPending={unassignPending}
                removePending={removePending}
                onUnassign={onUnassign}
                onRemove={onDeleting}
              />
            </div>
          ) : (
            <EmptyState>No {status === "all" ? "" : `${status} `}documents.</EmptyState>
          )}
        </Results>
      </div>

      {totalCount > PAGE_SIZE ? (
        <div className="opBetween opFooter">
          <span className="opMuted">
            {totalCount} document{totalCount === 1 ? "" : "s"} · Page {Math.min(page, totalPages)} of {totalPages}
          </span>
          <PageNumbers value={Math.min(page, totalPages)} total={totalPages} onChange={onPageChange} />
        </div>
      ) : null}
    </div>
  )
}

function DocumentsTable({
  documents,
  unassignPending,
  removePending,
  onUnassign,
  onRemove,
}: {
  documents: Array<{
    attachment: {
      id: string
      originalName: string
      contentType: string
      uploadedAt: string | Date
    }
    assignmentState: "assigned" | "unassigned"
    entry: {
      id: string
      date: string
      amount: number
      currency: string
      direction: string
      counterpartyName: string | null
      status: string
    } | null
    bankAccount: {
      id: string
      displayName: string
      bankName: string | null
      currency: string
    } | null
    legalEntity: {
      id: string
      name: string
    } | null
  }>
  unassignPending: boolean
  removePending: boolean
  onUnassign: (id: string) => void
  onRemove: (id: string) => void
}) {
  return (
    <table>
      <thead>
        <tr>
          <th>File</th>
          <th>Assignment</th>
          <th>Legal entity</th>
          <th>Bank account</th>
          <th>Entry</th>
          <th>Counterparty</th>
          <th>Status</th>
          <th aria-label="Actions" />
        </tr>
      </thead>
      <tbody>
        {documents.map(({ attachment, assignmentState, entry, bankAccount, legalEntity }) => (
          <tr key={attachment.id} {...clickableRow} data-return-row={attachment.id} data-assignment={assignmentState}>
            <td data-label="File">
              <div className="opStack opTight">
                <a
                  className="attachmentPreview"
                  data-row-action={assignmentState === "assigned" ? "" : undefined}
                  href={attachmentPreviewUrl(attachment)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{attachment.originalName}</span>
                </a>
                <span className="opMuted">Uploaded {new Date(attachment.uploadedAt).toLocaleString()}</span>
                <AttachmentDownload file={attachment} />
              </div>
            </td>
            <td data-label="Assignment">
              {assignmentState === "unassigned" ? (
                <Link
                  data-row-action=""
                  to="/documents/$documentId/match"
                  params={{ documentId: attachment.id }}
                  className="opLink"
                >
                  Match
                </Link>
              ) : (
                <span>Assigned</span>
              )}
            </td>
            <td data-label="Legal entity">{legalEntity?.name ?? "-"}</td>
            <td data-label="Bank account">
              {bankAccount ? (
                <div className="opStack opTight">
                  <span>{bankAccount.displayName}</span>
                  {bankAccount.bankName ? <span className="opMuted">{bankAccount.bankName}</span> : null}
                </div>
              ) : (
                "-"
              )}
            </td>
            <td data-label="Entry">
              {entry ? (
                <div className="opStack opTight">
                  <span>{entry.date}</span>
                  <span className="opMuted">
                    {entry.direction === "C" ? "+" : "-"}
                    {formatMinor(entry.amount, entry.currency as Currency)}
                  </span>
                </div>
              ) : (
                "-"
              )}
            </td>
            <td data-label="Counterparty">{entry?.counterpartyName ?? "-"}</td>
            <td data-label="Status">{entry?.status ?? "-"}</td>
            <td className="documentAction">
              <div className="opEnd">
                {assignmentState === "assigned" ? (
                  <span title="Unassign">
                    <Button
                      aria-label={`Unassign ${attachment.originalName}`}
                      data-agent-confirm="Unassign document"
                      onClick={() => onUnassign(attachment.id)}
                      disabled={unassignPending}
                      aria-busy={unassignPending}
                    >
                      <IconLinkOff size={14} />
                    </Button>
                  </span>
                ) : (
                  <span title="Delete">
                    <Button
                      aria-label={`Delete ${attachment.originalName}`}
                      onClick={() => onRemove(attachment.id)}
                      disabled={removePending}
                      aria-busy={removePending}
                      className="danger"
                    >
                      <IconTrash size={14} />
                    </Button>
                  </span>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
