import { IconCheck, IconEye, IconEyeOff } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { Input } from "@ui-sdk/react/input"
import { Textarea } from "@ui-sdk/react/textarea"
import { useState, type ComponentProps, type ReactNode } from "react"

import { FormField } from "./form-field"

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
    <FormField className="opField" label={label} error={error}>
      {multiline ? (
        <Textarea
          rows={3}
          required={props.required}
          disabled={props.disabled}
          maxLength={props.maxLength}
          placeholder={props.placeholder}
          value={value ?? ""}
          onValueChange={(v) => onChange?.(v)}
        />
      ) : (
        <div className="opControl">
          <Input
            pattern={props.required && (!type || type === "text") ? ".*\\S.*" : undefined}
            {...rest}
            type={visible ? "text" : type}
            value={value ?? ""}
            onValueChange={(v) => onChange?.(v)}
          />
          {type === "password" && (
            <Button type="button" aria-label={(visible ? "Hide " : "Show ") + label} onClick={() => set(!visible)}>
              {visible ? <IconEyeOff size={16} /> : <IconEye size={16} />}
            </Button>
          )}
        </div>
      )}
    </FormField>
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
