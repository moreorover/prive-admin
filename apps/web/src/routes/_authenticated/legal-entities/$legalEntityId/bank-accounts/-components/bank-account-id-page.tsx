import { IconPencil } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { LoadError } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { BackLink } from "@/routes/-components/back-link"

import type { BankAccountFormValues } from "../-actions/bank-account-actions"

import { Editor } from "../../../../customers/-components/customer-dialogs"
import { BankAccountForm } from "./bank-account-form-modals"
type LegalEntityOption = { id: string; name: string }
export type BankAccount = {
  id: string
  legalEntityId: string
  iban: string
  currency: string
  bankName: string | null
  swift: string | null
  displayName: string
  legalEntity?: { id: string; name: string } | null
}

export function BankAccountPage({
  bankAccountId,
  legalEntityId,
  legalEntities,
  bankAccount,
  createPending,
  updatePending,
  editing,
  onEdit,
  error,
  onCreate,
  onUpdate,
}: {
  bankAccountId: string
  legalEntityId: string
  legalEntities: LegalEntityOption[]
  bankAccount: BankAccount | undefined
  createPending: boolean
  updatePending: boolean
  editing: boolean
  onEdit: (open: boolean) => void
  error?: string
  onCreate: (values: BankAccountFormValues) => void
  onUpdate: (values: BankAccountFormValues & { id: string }) => void
}) {
  if (bankAccountId === "new")
    return (
      <>
        <div className="entityBar">
          <h2>New bank account</h2>
        </div>
        <div className="accountCreate">
          <BankAccountForm
            legalEntityId={legalEntityId}
            legalEntities={legalEntities}
            error={error}
            pending={createPending}
            onSave={onCreate}
          />
        </div>
      </>
    )
  if (!bankAccount) return <LoadError>Bank account unavailable.</LoadError>
  return (
    <>
      <BackLink
        className="accountBack"
        fallback={<Link to="/legal-entities/$legalEntityId/bank-accounts" params={{ legalEntityId }} />}
      >
        All bank accounts
      </BackLink>
      <div className="entityBar">
        <h2 className="bankTitle">{bankAccount.displayName}</h2>
        <Link to="/bank-transactions" search={{ entityId: legalEntityId, bankAccountId, page: 1 }}>
          Bank transactions
        </Link>
        <Button onClick={() => onEdit(true)}>
          <IconPencil size={15} />
          Edit account
        </Button>
      </div>
      <dl className="bankData">
        <div {...clickableRow} data-return-row="entity">
          <dt>Legal entity</dt>
          <dd>
            <Link
              data-row-action=""
              to="/legal-entities/$legalEntityId/overview"
              params={{ legalEntityId: bankAccount.legalEntityId }}
            >
              {bankAccount.legalEntity?.name ??
                legalEntities.find((e) => e.id === bankAccount.legalEntityId)?.name ??
                "—"}
            </Link>
          </dd>
        </div>
        {[
          ["IBAN", bankAccount.iban],
          ["Currency", bankAccount.currency],
          ["Bank", bankAccount.bankName],
          ["SWIFT", bankAccount.swift],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      {editing && (
        <Editor
          title="Edit bank account"
          description={bankAccount.displayName}
          pending={updatePending}
          close={() => onEdit(false)}
        >
          <BankAccountForm
            legalEntityId={legalEntityId}
            legalEntities={legalEntities}
            bankAccount={bankAccount}
            error={error}
            pending={updatePending}
            onCancel={() => onEdit(false)}
            onSave={(v) => onUpdate({ ...v, id: bankAccountId })}
          />
        </Editor>
      )}
    </>
  )
}
