import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"
import { useState } from "react"

import { StartTimePicker } from "../../../-components/preview-controls"

export function FormActions({
  pending,
  disabled,
  onClose,
  label = "Save changes",
}: {
  pending: boolean
  disabled?: boolean
  onClose: () => void
  label?: string
}) {
  return (
    <footer>
      <Button type="button" disabled={pending} onClick={onClose}>
        Cancel
      </Button>
      <Button className="primary" type="submit" disabled={disabled || pending}>
        {pending ? "Saving…" : label}
      </Button>
    </footer>
  )
}
export function EditAppointmentForm({
  currentName,
  currentStartsAt,
  loading,
  onClose,
  onSubmit,
  availabilityMessage,
  busy = new Set(),
  onDateChange,
}: {
  currentName: string
  currentStartsAt: string
  loading: boolean
  onClose: () => void
  onSubmit: (v: { name: string; startsAt: string }) => void
  availabilityMessage?: string
  busy?: Set<string>
  onDateChange?: (date: string) => void
}) {
  const original = dayjs(currentStartsAt)
  const [name, setName] = useState(currentName)
  const [date, setDate] = useState(() => original.format("YYYY-MM-DD"))
  const [time, setTime] = useState(() => original.format("HH:mm"))
  const stamp = date + "T" + time
  const start = dayjs(stamp)
  const valid =
    (!availabilityMessage || stamp === original.format("YYYY-MM-DDTHH:mm")) &&
    start.isValid() &&
    start.format("YYYY-MM-DDTHH:mm") === stamp &&
    !busy.has(time) &&
    !!name.trim()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (valid && !loading)
          onSubmit({
            name: name.trim(),
            startsAt: stamp === original.format("YYYY-MM-DDTHH:mm") ? currentStartsAt : start.toISOString(),
          })
      }}
    >
      <Field>
        <FieldLabel>Title</FieldLabel>
        <Input name="title" required value={name} onValueChange={setName} />
      </Field>
      <Field>
        <FieldLabel>Starts at</FieldLabel>
        <Input
          name="date"
          type="date"
          required
          value={date}
          onValueChange={(v) => {
            setDate(v)
            onDateChange?.(v)
          }}
        />
      </Field>
      <StartTimePicker value={time} onChange={setTime} busy={busy} />
      {availabilityMessage && <span role="status">{availabilityMessage}</span>}
      {busy.has(time) && <span role="alert">This master already has a booking at this time.</span>}
      <FormActions pending={loading} disabled={!valid} onClose={onClose} />
    </form>
  )
}
