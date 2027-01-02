import { describe, expect, it } from "vite-plus/test"

import {
  filterDocumentMatchCandidates,
  formatCandidateAmount,
  getDocumentMatchFilterOptions,
  type DocumentMatchCandidate,
} from "./document-match-candidates"

const candidates: DocumentMatchCandidate[] = [
  {
    id: "entry-1",
    date: "2026-07-10",
    amount: 5000,
    currency: "EUR",
    direction: "C",
    counterpartyName: "Test Customer A",
    status: "PENDING",
    bankAccount: {
      id: "account-1",
      displayName: "TEST-ACCOUNT-1",
      bankName: "Swedbank",
      legalEntity: { id: "entity-1", name: "Test Legal Entity 1" },
    },
  },
  {
    id: "entry-2",
    date: "2026-07-09",
    amount: 37_000,
    currency: "EUR",
    direction: "C",
    counterpartyName: "Test Customer B",
    status: "PENDING",
    bankAccount: {
      id: "account-2",
      displayName: "TEST-ACCOUNT-2",
      bankName: "SEB Bankas",
      legalEntity: { id: "entity-2", name: "Test Legal Entity 2" },
    },
  },
]

describe("document match candidates", () => {
  it("filters candidates by separate fields", () => {
    expect(
      filterDocumentMatchCandidates(candidates, {
        legalEntityId: "entity-2",
        bankAccountId: "account-2",
        counterparty: "customer b",
        date: "2026-07-09",
        amount: "370",
      }).map((candidate) => candidate.id),
    ).toEqual(["entry-2"])
  })

  it("matches descriptions and decimal commas even when there is no counterparty name", () => {
    const invoice = { ...candidates[0]!, counterpartyName: null, purpose: "Invoice AB-123", amount: 401 }
    const filters = { legalEntityId: "", bankAccountId: "", date: "", counterparty: " ab-123 ", amount: "4,01" }
    expect(filterDocumentMatchCandidates([...candidates, invoice], filters)).toEqual([invoice])
    expect(filterDocumentMatchCandidates([invoice], { ...filters, amount: "4.01" })).toEqual([invoice])
    expect(filterDocumentMatchCandidates([invoice], { ...filters, counterparty: "Other" })).toEqual([])
  })

  it("derives bank account options from the selected legal entity", () => {
    expect(getDocumentMatchFilterOptions(candidates, "entity-1")).toEqual({
      legalEntities: [
        { value: "entity-1", label: "Test Legal Entity 1" },
        { value: "entity-2", label: "Test Legal Entity 2" },
      ],
      bankAccounts: [{ value: "account-1", label: "TEST-ACCOUNT-1 · Swedbank" }],
    })
  })

  it("formats debit candidate amounts with one direction sign", () => {
    expect(formatCandidateAmount({ amount: -170, currency: "EUR", direction: "D" })).toBe("-€1.70")
  })
})
