import { IconClock } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from "@ui-sdk/react/popover"
import { useRef, useState } from "react"

const slots = Array.from(
  { length: 96 },
  (_, i) => String(Math.floor(i / 4)).padStart(2, "0") + ":" + String((i % 4) * 15).padStart(2, "0"),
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
  const initialSlot = useRef<HTMLButtonElement>(null)
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
  const custom = validTime && !slots.includes(value)
  const times = custom ? [value, ...slots] : slots
  const start = validTime ? value : "08:00"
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
