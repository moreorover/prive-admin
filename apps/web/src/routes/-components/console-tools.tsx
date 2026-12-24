import type { ReactNode } from "react"

import { Field, FieldLabel, FieldError } from "@ui-sdk/react/field"
import { NumberInput, NumberInputGroup, NumberInputControl } from "@ui-sdk/react/number-input"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"

import { Pages } from "../_authenticated/customers/-components/customer-controls"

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
export function Switcher({
  label,
  data,
  value,
  onChange,
}: {
  label: string
  data: { label: string; value: string }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <SegmentedControl
      aria-label={label}
      value={value}
      onValueChange={(v) => {
        if (typeof v === "string") onChange(v)
      }}
    >
      <SegmentedControlIndicator />
      {data.map((i) => (
        <SegmentedControlItem key={i.value} value={i.value}>
          {i.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
export function PageNumbers({
  value,
  total,
  onChange,
}: {
  value: number
  total: number
  onChange: (v: number) => void
}) {
  return (
    <div className="opPages">
      <Pages page={value} count={total} size={1} change={onChange} />
    </div>
  )
}
