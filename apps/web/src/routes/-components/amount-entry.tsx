import type { ReactNode } from "react"

import { Field, FieldLabel, FieldError } from "@ui-sdk/react/field"
import { NumberInput, NumberInputGroup, NumberInputControl } from "@ui-sdk/react/number-input"
export function AmountEntry({
  label,
  value,
  onChange,
  prefix,
  min,
  max,
  error,
}: {
  label: string
  value?: number
  onChange: (value: number | string) => void
  prefix: string
  min: number
  max: number
  error?: ReactNode
}) {
  return (
    <Field className="opField" invalid={!!error}>
      <FieldLabel>
        {label} ({prefix})
      </FieldLabel>
      <NumberInput
        value={typeof value === "number" && Number.isFinite(value) ? value : null}
        min={min}
        max={max}
        step={0.01}
        format={{ minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }}
        onValueChange={(v) => onChange(v ?? "")}
      >
        <NumberInputGroup>
          <NumberInputControl aria-label={label} />
        </NumberInputGroup>
      </NumberInput>
      {error && (
        <FieldError render={<small role="alert" />} match={true}>
          {error}
        </FieldError>
      )}
    </Field>
  )
}
