import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { useState } from "react"

import { FormActions } from "../../appointments/-components/appointment-edit-modals"
import { Editor } from "./customer-controls"
export type CustomerCreateValues = { name: string; phoneNumber: string | null }
export function CustomerFormDialog({
  customer,
  pending,
  error,
  close,
  save,
}: {
  customer?: CustomerCreateValues
  pending: boolean
  error?: string
  close: () => void
  save: (v: CustomerCreateValues) => void
}) {
  const [name, setName] = useState(customer?.name ?? "")
  const [phone, setPhone] = useState(customer?.phoneNumber ?? "")
  return (
    <Editor
      title={customer ? "Edit customer" : "New customer"}
      description="Phone number is optional."
      pending={pending}
      error={error}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!pending && name.trim()) save({ name: name.trim(), phoneNumber: phone.trim() || null })
        }}
      >
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input name="name" required value={name} onValueChange={setName} />
        </Field>
        <Field>
          <FieldLabel>Phone number</FieldLabel>
          <Input name="phoneNumber" type="tel" value={phone} onValueChange={setPhone} />
        </Field>
        <FormActions
          pending={pending}
          disabled={!name.trim()}
          label={customer ? "Save changes" : "Create customer"}
          onClose={close}
        />
      </form>
    </Editor>
  )
}
