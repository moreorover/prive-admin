import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"

import { CURRENCY_OPTIONS, type Currency } from "@/lib/currency"
import { bankAccountSchema } from "@/lib/schemas"
import { useFields } from "@/lib/use-fields"
import { FormField } from "@/routes/-components/form-field"

import type { BankAccountFormValues } from "../-actions/bank-account-actions"
import type { BankAccount } from "./bank-account-id-page"

import { ChoiceField } from "../../../../../-components/desk-choice"

const currencies = CURRENCY_OPTIONS.map(({ value, label }) => ({ id: value, name: label }))
export function BankAccountForm({
  legalEntityId,
  legalEntities,
  bankAccount,
  error,
  pending,
  onSave,
  onCancel,
}: {
  legalEntityId: string
  legalEntities: { id: string; name: string }[]
  bankAccount?: BankAccount
  error?: string
  pending: boolean
  onSave: (values: BankAccountFormValues) => void
  onCancel?: () => void
}) {
  const { values, set, submit, errors } = useFields<BankAccountFormValues>(
    {
      legalEntityId: bankAccount?.legalEntityId ?? legalEntityId,
      iban: bankAccount?.iban ?? "",
      bankName: bankAccount?.bankName ?? "",
      displayName: bankAccount?.displayName ?? "",
      currency: (bankAccount?.currency as Currency) ?? "EUR",
      swift: bankAccount?.swift ?? "",
    },
    bankAccountSchema,
  )
  return (
    <form
      onSubmit={submit(() => {
        if (!pending)
          onSave({
            ...values,
            displayName: values.displayName.trim(),
            bankName: values.bankName.trim(),
            swift: values.swift.trim(),
          })
      })}
    >
      {error && <p role="alert">{error}</p>}
      <div className="accountInputs">
        <FormField label="Display name" error={errors.displayName}>
          <Input
            name="displayName"
            required
            maxLength={120}
            value={values.displayName}
            onValueChange={(displayName) => set("displayName", displayName)}
          />
        </FormField>
        <ChoiceField
          label="Legal entity"
          error={errors.legalEntityId}
          value={legalEntities.find((e) => e.id === values.legalEntityId)}
          options={legalEntities}
          placeholder="Choose entity"
          change={({ id }) => set("legalEntityId", id)}
        />
        <FormField label="IBAN" error={errors.iban}>
          <Input
            name="iban"
            required
            placeholder="LT00 0000 0000 0000 0000"
            value={values.iban}
            onValueChange={(iban) => set("iban", iban.replace(/\s+/g, "").toUpperCase())}
          />
        </FormField>
        <ChoiceField
          label="Currency"
          error={errors.currency}
          value={currencies.find((c) => c.id === values.currency)}
          options={currencies}
          placeholder="Currency"
          change={({ id }) => set("currency", id as Currency)}
        />
        <FormField label="Bank name" error={errors.bankName}>
          <Input
            name="bankName"
            maxLength={120}
            value={values.bankName}
            onValueChange={(bankName) => set("bankName", bankName)}
          />
        </FormField>
        <FormField label="SWIFT" error={errors.swift}>
          <Input name="swift" maxLength={11} value={values.swift} onValueChange={(swift) => set("swift", swift)} />
        </FormField>
      </div>
      <footer>
        {onCancel ? (
          <Button type="button" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        ) : (
          <Link to="/legal-entities/$legalEntityId/bank-accounts" params={{ legalEntityId: values.legalEntityId }}>
            Cancel
          </Link>
        )}
        <Button type="submit" className="primary" aria-busy={pending} disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </footer>
    </form>
  )
}
