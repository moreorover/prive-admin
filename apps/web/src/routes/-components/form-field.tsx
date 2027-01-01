import type { ReactNode } from "react"

import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field"

export function FormField({
  label,
  error,
  children,
  className,
}: {
  label: string
  error?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Field className={className} invalid={error ? true : undefined}>
      <FieldLabel>{label}</FieldLabel>
      {children}
      {error ? (
        <FieldError match render={<small role="alert" />}>
          {error}
        </FieldError>
      ) : (
        <FieldError render={<small role="alert" />} />
      )}
    </Field>
  )
}
