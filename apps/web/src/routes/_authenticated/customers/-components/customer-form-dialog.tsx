import { Input } from "@ui-sdk/react/input"
import { useState } from "react"

import { FormActions } from "@/routes/-components/form-actions"
import { FormField } from "@/routes/-components/form-field"

import { Editor } from "./customer-dialogs"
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
        <FormField label="Name" error={name && !name.trim() ? "Name is required" : undefined}>
          <Input name="name" required value={name} onValueChange={setName} />
        </FormField>
        <FormField label="Phone number">
          <Input name="phoneNumber" type="tel" value={phone} onValueChange={setPhone} />
        </FormField>
        <FormActions
          pending={pending}

          label={customer ? "Save changes" : "Create customer"}
          onClose={close}
        />
      </form>
    </Editor>
  )
}
