import type { ReactNode } from "react"

import { NumberInput, NumberInputGroup, NumberInputControl } from "@ui-sdk/react/number-input"

import { FormField } from "./form-field"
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
    <FormField className="opField" label={label + " (" + prefix + ")"} error={error}>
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
    </FormField>
  )
}
