import type { ReactNode } from "react"

import { IconArrowLeft } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { useState } from "react"

import { attachmentPreviewUrl } from "@/components/attachment-preview"
import {
  filterDocumentMatchCandidates,
  formatCandidateAmount,
  getDocumentMatchFilterOptions,
  type DocumentMatchCandidate,
  type DocumentMatchCandidateFilters,
} from "@/lib/document-match-candidates"
import { Entry } from "@/routes/-components/console-fields"
import { HeadingBar, Panel } from "@/routes/-components/console-layout"
import { PageNumbers } from "@/routes/-components/page-numbers"
import { Pick } from "@/routes/-components/select-field"

import { MATCH_CANDIDATES_PAGE_SIZE } from "../-data/match-data"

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
  isError: boolean
}

export function DocumentMatchPage({
  page,
  documentQuery,
  matchCandidatesData,
  matchCandidatesIsError,
  assignPending,
  onAssign,
  onPageChange,
}: {
  page: number
  documentQuery: DocumentQuery
  matchCandidatesData: DocumentMatchCandidate[] | undefined
  matchCandidatesIsError: boolean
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

  const pageIsLoading = documentQuery.isPending

  return (
    <div className="opScreen">
      <Link to="/documents">
        <div className="opRow">
          <IconArrowLeft size={12} />
          Back to documents
        </div>
      </Link>

      <HeadingBar
        title="Match document"
        description="Choose the bank entry this uploaded document belongs to."
        actions={
          <Link to="/documents" className="opLink">
            Cancel
          </Link>
        }
      />

      <BoxWithLoader visible={pageIsLoading}>
        {documentQuery.isError ? (
          <Panel>
            <span className="opError">Unable to load document.</span>
          </Panel>
        ) : document ? (
          <div className="opSplit">
            <div>
              <Panel>
                <div className="opStack">
                  <div className="opStack opTight">
                    <span className="opMuted">Document</span>
                    <span className="opBold">{document.originalName}</span>
                    <span className="opMuted">Uploaded {new Date(document.uploadedAt).toLocaleString()}</span>
                  </div>
                  <a href={attachmentPreviewUrl(document)} target="_blank" rel="noopener noreferrer" className="opLink">
                    Preview document
                  </a>
                  {document.bankStatementEntryId ? (
                    <span className="opMuted">This document is already matched.</span>
                  ) : null}
                </div>
              </Panel>
            </div>

            <div>
              <Panel>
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
                      placeholder="50.00"
                      value={filters.amount}
                      onChange={(event) => updateFilters({ amount: event })}
                    />
                  </div>

                  {matchCandidatesIsError ? (
                    <span className="opError">Unable to load match candidates.</span>
                  ) : (
                    <>
                      <div className="opBetween">
                        <span className="opBold">Pending entries</span>
                        <span className="opMuted">
                          {start}-{end} of {candidatesTotalCount} shown
                        </span>
                      </div>

                      {filteredCandidates.length > 0 ? (
                        <div className="opStack">
                          {filteredCandidates.map((candidate) => (
                            <CandidateCard
                              key={candidate.id}
                              candidate={candidate}
                              assignPending={assignPending}
                              disabled={!!document.bankStatementEntryId}
                              onMatch={() => onAssign(candidate.id)}
                            />
                          ))}
                        </div>
                      ) : (
                        <span className="opMuted">
                          {candidates.length > 0
                            ? "No candidates match these filters."
                            : "No pending entries on this page."}
                        </span>
                      )}

                      {totalPages > 1 ? (
                        <div className="opEnd">
                          <PageNumbers value={Math.min(page, totalPages)} total={totalPages} onChange={onPageChange} />
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              </Panel>
            </div>
          </div>
        ) : null}
      </BoxWithLoader>
    </div>
  )
}

function BoxWithLoader({ visible, children }: { visible: boolean; children: ReactNode }) {
  return (
    <div style={{ position: "relative" }}>
      {visible && (
        <span role="status" className="opMuted">
          Updating…
        </span>
      )}
      {children}
    </div>
  )
}

function CandidateCard({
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
    <div className="opCard">
      <div className="opStack">
        <div className="opBetween">
          <div className="opStack opTight">
            <span className="opBold">{candidate.bankAccount.legalEntity.name}</span>
            <span className="opMuted">
              {candidate.bankAccount.displayName}
              {candidate.bankAccount.bankName ? ` · ${candidate.bankAccount.bankName}` : ""}
            </span>
          </div>
          <span className="opBadge">{candidate.status}</span>
        </div>

        <div className="opBetween">
          <div className="opStack opTight">
            <span className="opMuted">{candidate.date}</span>
            <span>{candidate.counterpartyName ?? "No counterparty"}</span>
          </div>
          <div className="opStack">
            <span className="opBold">{formatCandidateAmount(candidate)}</span>
            <Button
              onClick={onMatch}
              disabled={assignPending || disabled}
              aria-busy={assignPending}
              className="primary"
            >
              Match document
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
