import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { useState } from "react"

import { AttachmentDownload } from "@/components/attachment-download"
import { attachmentPreviewUrl } from "@/components/attachment-preview"
import { Results, EmptyState } from "@/components/page-state"
import {
  filterDocumentMatchCandidates,
  formatCandidateAmount,
  getDocumentMatchFilterOptions,
  type DocumentMatchCandidate,
  type DocumentMatchCandidateFilters,
} from "@/lib/document-match-candidates"
import { BackLink } from "@/routes/-components/back-link"
import { Entry } from "@/routes/-components/console-fields"
import { FormError } from "@/routes/-components/form-error"
import { PageNumbers } from "@/routes/-components/page-numbers"
import { Pick } from "@/routes/-components/select-field"

import { MATCH_CANDIDATES_PAGE_SIZE } from "../-data/match-data"
import "./match.css"

type DocumentQuery = {
  data:
    | {
        id: string
        originalName: string
        contentType: string
        uploadedAt: string | Date
        bankStatementEntryId: string | null
      }
    | undefined
  isPending: boolean
  isFetching?: boolean
  isError: boolean
}

export function DocumentMatchPage({
  page,
  documentQuery,
  matchCandidatesData,
  matchCandidatesIsError,
  retryDocument,
  retryCandidates,
  candidatesFetching,
  assignError,
  assignPending,
  onAssign,
  onPageChange,
}: {
  page: number
  documentQuery: DocumentQuery
  matchCandidatesData: DocumentMatchCandidate[] | undefined
  matchCandidatesIsError: boolean
  retryDocument?: () => void
  retryCandidates?: () => void
  candidatesFetching?: boolean
  assignError?: string
  assignPending: boolean
  onAssign: (entryId: string) => void
  onPageChange: (page: number) => void
}) {
  const [filters, setFilters] = useState<DocumentMatchCandidateFilters>({
    legalEntityId: "",
    bankAccountId: "",
    counterparty: "",
    date: "",
    amount: "",
  })

  const document = documentQuery.data

  const candidates = matchCandidatesData ?? []
  const { legalEntities, bankAccounts } = getDocumentMatchFilterOptions(candidates, filters.legalEntityId)
  const matches = filterDocumentMatchCandidates(candidates, filters)
  const candidatesTotalCount = matches.length
  const totalPages = Math.max(1, Math.ceil(candidatesTotalCount / MATCH_CANDIDATES_PAGE_SIZE))
  const offset = (Math.min(page, totalPages) - 1) * MATCH_CANDIDATES_PAGE_SIZE
  const filteredCandidates = matches.slice(offset, offset + MATCH_CANDIDATES_PAGE_SIZE)
  const start = candidatesTotalCount === 0 ? 0 : offset + 1
  const end = offset + filteredCandidates.length
  const updateFilters = (nextFilters: Partial<DocumentMatchCandidateFilters>) => {
    if (page !== 1) onPageChange(1)
    setFilters((currentFilters) => ({ ...currentFilters, ...nextFilters }))
  }

  return (
    <div className="opScreen recordPage">
      <div className="recordHeading">
        <BackLink className="opLink" fallback={<Link to="/documents" />}>
          Back to documents
        </BackLink>
        <h1>Match document</h1>
      </div>
      <FormError message={assignError} />
      <Results
        resource="document"
        ready={!!document}
        failed={documentQuery.isError}
        updating={documentQuery.isFetching}
        onRetry={retryDocument}
      >
        {document ? (
          <div className="matchDesk">
            <div>
              <div className="opStack">
                <div className="opStack opTight">
                  <span className="opMuted">Document</span>
                  <span className="opBold">{document.originalName}</span>
                  <span className="opMuted">Uploaded {new Date(document.uploadedAt).toLocaleString()}</span>
                </div>
                <div className="opRow">
                  <a
                    href={attachmentPreviewUrl(document)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opLink attachmentPreview"
                  >
                    Preview document
                  </a>
                  <AttachmentDownload file={document} />
                </div>
                {document.bankStatementEntryId ? (
                  <span className="opMuted">This document is already matched.</span>
                ) : null}
              </div>
            </div>

            <div>
              <div className="opStack">
                <div className="opGrid">
                  <Pick
                    label="Legal entity"
                    placeholder="All legal entities"
                    value={filters.legalEntityId}
                    clearable={true}
                    data={legalEntities}
                    searchable={true}
                    onChange={(value) => {
                      updateFilters({ legalEntityId: value ?? "", bankAccountId: "" })
                    }}
                  />
                  <Pick
                    label="Bank account"
                    placeholder="All bank accounts"
                    value={filters.bankAccountId}
                    clearable={true}
                    data={bankAccounts}
                    searchable={true}
                    onChange={(value) => updateFilters({ bankAccountId: value ?? "" })}
                  />
                  <Entry
                    label="Counterparty"
                    placeholder="Name or description"
                    value={filters.counterparty}
                    onChange={(event) => updateFilters({ counterparty: event })}
                  />
                  <Entry
                    label="Date"
                    placeholder="YYYY-MM-DD"
                    value={filters.date}
                    onChange={(value) => updateFilters({ date: value ?? "" })}
                    type="date"
                  />
                  <Entry
                    label="Amount"
                    inputMode="decimal"
                    placeholder="50.00"
                    value={filters.amount}
                    onChange={(event) => updateFilters({ amount: event })}
                  />
                </div>

                <Results
                  resource="match candidates"
                  ready={!!matchCandidatesData}
                  failed={matchCandidatesIsError}
                  updating={candidatesFetching}
                  onRetry={retryCandidates}
                >
                  <div className="opBetween">
                    <span className="opBold">Pending entries</span>
                    <span className="opMuted">
                      {start}-{end} of {candidatesTotalCount} shown
                    </span>
                  </div>

                  {filteredCandidates.length > 0 ? (
                    <div className="matchRows">
                      {filteredCandidates.map((candidate) => (
                        <CandidateRow
                          key={candidate.id}
                          candidate={candidate}
                          assignPending={assignPending}
                          disabled={!!document.bankStatementEntryId}
                          onMatch={() => onAssign(candidate.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <EmptyState compact>
                      {candidates.length > 0
                        ? "No candidates match these filters."
                        : "No pending entries on this page."}
                    </EmptyState>
                  )}

                  {totalPages > 1 ? (
                    <div className="opEnd">
                      <PageNumbers value={Math.min(page, totalPages)} total={totalPages} onChange={onPageChange} />
                    </div>
                  ) : null}
                </Results>
              </div>
            </div>
          </div>
        ) : null}
      </Results>
    </div>
  )
}

function CandidateRow({
  candidate,
  assignPending,
  disabled,
  onMatch,
}: {
  candidate: DocumentMatchCandidate
  assignPending: boolean
  disabled: boolean
  onMatch: () => void
}) {
  return (
    <div className="matchRow">
      <div className="opStack opTight">
        <strong>{candidate.counterpartyName || candidate.purpose || "No counterparty"}</strong>
        {candidate.counterpartyName && candidate.purpose && candidate.purpose !== candidate.counterpartyName && (
          <span>{candidate.purpose}</span>
        )}
        <span className="opMuted">
          {candidate.date} · {candidate.status}
        </span>
      </div>
      <div className="opStack opTight">
        <span>{candidate.bankAccount.legalEntity.name}</span>
        <span className="opMuted">
          {candidate.bankAccount.displayName}
          {candidate.bankAccount.bankName ? ` · ${candidate.bankAccount.bankName}` : ""}
        </span>
      </div>
      <strong>{formatCandidateAmount(candidate)}</strong>
      <Button
        onClick={onMatch}
        disabled={assignPending || disabled}
        aria-busy={assignPending}
        className="primary"
        data-agent-confirm="Match document"
      >
        Match document
      </Button>
    </div>
  )
}
