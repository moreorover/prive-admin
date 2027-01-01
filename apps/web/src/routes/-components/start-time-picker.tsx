import { IconClock } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from "@ui-sdk/react/popover"
import { useRef, useState } from "react"

import { FormField } from "@/routes/-components/form-field"

const slots = Array.from(
  { length: 96 },
  (_, i) => String(Math.floor(i / 4)).padStart(2, "0") + ":" + String((i % 4) * 15).padStart(2, "0"),
)

export function StartTimePicker({
  value,
  busy,
  error,
  onChange,
}: {
  value: string
  busy: Set<string>
  error?: string
  onChange: (time: string) => void
}) {
  const [open, setOpen] = useState(false)
  const initialSlot = useRef<HTMLButtonElement>(null)
  const [blurred, setBlurred] = useState(false)
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
  const message =
    error ??
    (busy.has(value)
      ? "This master already has a booking at this time."
      : !validTime && (blurred || value.length >= 5)
        ? "Enter a 24-hour time, for example 10:15."
        : undefined)
  const custom = validTime && !slots.includes(value)
  const times = custom ? [value, ...slots] : slots
  const start = validTime ? value : "08:00"
  return (
    <div className="timePicker">
      <FormField label="Start time" error={message}>
        <Input
          name="start"
          onBlur={() => setBlurred(true)}
          onFocus={() => setBlurred(false)}
          required
          inputMode="numeric"
          placeholder="HH:MM"
          pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
          title="Enter a 24-hour time, for example 1015 or 10:15"
          value={value}
          onValueChange={(text) => onChange(text.replace(/^([0-9]{2})([0-9]{2})$/, "$1:$2"))}
        />
      </FormField>
      <Popover
        open={open}
        onOpenChange={setOpen}
        onOpenChangeComplete={(shown) => {
          const slot = initialSlot.current
          const grid = slot?.parentElement
          if (shown && slot && grid)
            grid.scrollTop = slot.offsetTop - (validTime ? (grid.clientHeight - slot.offsetHeight) / 2 : 4)
        }}
      >
        <PopoverTrigger>
          <IconClock size={16} />
          Pick time
        </PopoverTrigger>
        <PopoverContent
          className="slots"
          align="end"
          sideOffset={5}
          initialFocus={!busy.has(start) ? "[data-start]" : undefined}
        >
          <PopoverTitle>Start time · 24h</PopoverTitle>
          <p>Crossed-out times are booked.</p>
          <div className="slotGrid">
            {times.map((time) => (
              <Button
                key={time}
                ref={time === start ? initialSlot : undefined}
                data-start={time === start ? "" : undefined}
                data-custom={custom && time === value ? "" : undefined}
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
