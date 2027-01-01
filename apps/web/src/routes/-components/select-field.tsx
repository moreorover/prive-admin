import type { ReactNode } from "react"

import { IconChevronDown } from "@tabler/icons-react"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectList,
  SelectItem,
  SelectInput,
  SelectEmpty,
} from "@ui-sdk/react/select"

import { FormField } from "./form-field"
export function Pick({
  label,
  error,
  value,
  onChange,
  placeholder,
  data,
  searchValue,
  onSearchChange,
  clearable,
  searchable,
  disabled,
  required,
}: {
  label: string
  error?: ReactNode
  value?: string | null
  onChange: (value: string) => void
  placeholder?: string
  data: readonly (string | { value: string; label: string })[]
  searchValue?: string
  onSearchChange?: (value: string) => void
  clearable?: boolean
  searchable?: boolean
  disabled?: boolean
  required?: boolean
}) {
  const items = data.map((i) => (typeof i === "string" ? { label: i, value: i } : i))
  if (clearable && !items.some((i) => i.value === "")) items.unshift({ value: "", label: placeholder ?? "All" })
  return (
    <FormField className="opField" label={label} error={error}>
      <Select<string>
        disabled={disabled}
        value={value ?? null}
        onValueChange={(v) => onChange(v ?? "")}
        {...(onSearchChange ? { filter: false as const, query: searchValue ?? "", onQueryChange: onSearchChange } : {})}
      >
        <SelectTrigger aria-label={label} aria-required={required}>
          <span>{items.find((i) => i.value === value)?.label ?? placeholder ?? "Choose…"}</span>
          <IconChevronDown size={15} />
        </SelectTrigger>
        <SelectContent sideOffset={4}>
          {searchable && <SelectInput placeholder="Search…" aria-label={"Search " + label} />}
          <SelectEmpty>No matches</SelectEmpty>
          <SelectList>
            {items.map((i) => (
              <SelectItem key={i.value} label={i.label} value={i.value}>
                {i.label}
              </SelectItem>
            ))}
          </SelectList>
        </SelectContent>
      </Select>
    </FormField>
  )
}
