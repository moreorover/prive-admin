import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { useState } from "react"

import { CURRENCY_OPTIONS, type Currency } from "@/lib/currency"
import { bankAccountSchema } from "@/lib/schemas"

import type { BankAccountFormValues } from "../-actions/bank-account-actions"
import type { BankAccount } from "./bank-account-id-page"

import { Choice } from "../../../../../-components/desk-choice"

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
  const [values, set] = useState<BankAccountFormValues>({
    legalEntityId: bankAccount?.legalEntityId ?? legalEntityId,
    iban: bankAccount?.iban ?? "",
    bankName: bankAccount?.bankName ?? "",
    displayName: bankAccount?.displayName ?? "",
    currency: (bankAccount?.currency as Currency) ?? "EUR",
    swift: bankAccount?.swift ?? "",
  })
  const [validation, setValidation] = useState<string>()
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const next = {
          ...values,
          displayName: values.displayName.trim(),
          bankName: values.bankName.trim(),
          swift: values.swift.trim(),
        }
        const result = bankAccountSchema.safeParse(next)
        if (!result.success) {
          setValidation(result.error.issues[0]?.message)
          return
        }
        setValidation(undefined)
        if (!pending) onSave(next)
      }}
    >
      {(validation || error) && <p role="alert">{validation || error}</p>}
      <div className="accountInputs">
        <Field>
          <FieldLabel>Display name</FieldLabel>
          <Input
            name="displayName"
            required
            maxLength={120}
            value={values.displayName}
            onValueChange={(displayName) => set({ ...values, displayName })}
          />
        </Field>
        <div className="entityChoice">
          <span>Legal entity</span>
          <Choice
            label="Legal entity"
            value={legalEntities.find((e) => e.id === values.legalEntityId)}
            options={legalEntities}
            placeholder="Choose entity"
            change={({ id }) => set({ ...values, legalEntityId: id })}
          />
        </div>
        <Field>
          <FieldLabel>IBAN</FieldLabel>
          <Input
            name="iban"
            required
            placeholder="LT00 0000 0000 0000 0000"
            value={values.iban}
            onValueChange={(iban) => set({ ...values, iban: iban.replace(/\s+/g, "").toUpperCase() })}
          />
        </Field>
        <div className="entityChoice">
          <span>Currency</span>
          <Choice
            label="Currency"
            value={currencies.find((c) => c.id === values.currency)}
            options={currencies}
            placeholder="Currency"
            change={({ id }) => set({ ...values, currency: id as Currency })}
          />
        </div>
        <Field>
          <FieldLabel>Bank name</FieldLabel>
          <Input
            name="bankName"
            maxLength={120}
            value={values.bankName}
            onValueChange={(bankName) => set({ ...values, bankName })}
          />
        </Field>
        <Field>
          <FieldLabel>SWIFT</FieldLabel>
          <Input
            name="swift"
            maxLength={11}
            value={values.swift}
            onValueChange={(swift) => set({ ...values, swift })}
          />
        </Field>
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
        <Button type="submit" className="primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </footer>
    </form>
  )
}
