import { IconCheck, IconChevronDown, IconEye, IconEyeOff } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { Field, FieldLabel, FieldError } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectList,
  SelectItem,
  SelectInput,
  SelectEmpty,
} from "@ui-sdk/react/select"
import { Textarea } from "@ui-sdk/react/textarea"
import { useState, type ComponentProps, type ReactNode } from "react"

type Label = { label: string; error?: ReactNode }
export function Entry({
  label,
  error,
  multiline,
  type,
  ...props
}: Label &
  Omit<ComponentProps<typeof Input>, "value" | "onChange" | "ref" | "onValueChange"> & {
    multiline?: boolean
    value?: string | null
    onChange?: (value: string) => void
  }) {
  const [visible, set] = useState(false)
  const { value, onChange, ...rest } = props
  return (
    <Field className="opField" invalid={!!error}>
      <FieldLabel>{label}</FieldLabel>
      {multiline ? (
        <Textarea
          rows={3}
          maxLength={props.maxLength}
          placeholder={props.placeholder}
          value={value ?? ""}
          onValueChange={(v) => onChange?.(v)}
        />
      ) : (
        <div className="opControl">
          <Input {...rest} type={visible ? "text" : type} value={value ?? ""} onValueChange={(v) => onChange?.(v)} />
          {type === "password" && (
            <Button type="button" aria-label={(visible ? "Hide " : "Show ") + label} onClick={() => set(!visible)}>
              {visible ? <IconEyeOff size={16} /> : <IconEye size={16} />}
            </Button>
          )}
        </div>
      )}
      {error && (
        <FieldError render={<small role="alert" />} match={true}>
          {error}
        </FieldError>
      )}
    </Field>
  )
}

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
}: Label & {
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
    <Field className="opField" invalid={!!error}>
      <FieldLabel>{label}</FieldLabel>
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
      {error && (
        <FieldError render={<small role="alert" />} match={true}>
          {error}
        </FieldError>
      )}
    </Field>
  )
}
export function Tick({
  label,
  checked,
  onChange,
}: {
  label: string
  checked?: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="opTick">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)}>
        <CheckboxIndicator>
          <IconCheck size={14} />
        </CheckboxIndicator>
      </Checkbox>
      {label}
    </label>
  )
}
