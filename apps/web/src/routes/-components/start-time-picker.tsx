import { IconClock } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from "@ui-sdk/react/popover"
import { useState } from "react"

const slots = Array.from(
  { length: 48 },
  (_, i) => String(8 + Math.floor(i / 4)).padStart(2, "0") + ":" + String((i % 4) * 15).padStart(2, "0"),
)

export function StartTimePicker({
  value,
  busy,
  onChange,
}: {
  value: string
  busy: Set<string>
  onChange: (time: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="timePicker">
      <Field>
        <FieldLabel>Start time</FieldLabel>
        <Input
          name="start"
          required
          inputMode="numeric"
          placeholder="HH:MM"
          pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
          title="Enter a 24-hour time, for example 1015 or 10:15"
          value={value}
          onValueChange={(text) => onChange(text.replace(/^([0-9]{2})([0-9]{2})$/, "$1:$2"))}
        />
      </Field>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger>
          <IconClock size={16} />
          Pick time
        </PopoverTrigger>
        <PopoverContent className="slots" align="end" sideOffset={5}>
          <PopoverTitle>Start time · 24h</PopoverTitle>
          <p>Crossed-out times are booked.</p>
          <div>
            {slots.map((time) => (
              <Button
                key={time}
                disabled={busy.has(time)}
                aria-pressed={value === time}
                onClick={() => {
                  onChange(time)
                  setOpen(false)
                }}
              >
                {time}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
