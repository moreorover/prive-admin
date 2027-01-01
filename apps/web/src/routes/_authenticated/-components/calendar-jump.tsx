import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react/calendar"
import { Field, FieldError } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { useState } from "react"

export default function DateJump({ date, onPick }: { date: string; onPick: (date: string) => void }) {
  const [draft, setDraft] = useState(date)
  return (
    <>
      <Calendar
        value={date}
        weekStartsOn={1}
        onValueChange={(value) => {
          if (typeof value === "string") onPick(value)
        }}
      >
        <div className="jumpMonth">
          <CalendarPrevious aria-label="Previous month">
            <IconChevronLeft size={16} />
          </CalendarPrevious>
          <CalendarHeading />
          <CalendarNext aria-label="Next month">
            <IconChevronRight size={16} />
          </CalendarNext>
        </div>
        <CalendarGrid>
          <CalendarWeekdays>{(index) => <CalendarWeekday index={index} />}</CalendarWeekdays>
          <CalendarWeeks>{(cell) => <CalendarDay value={cell.date} />}</CalendarWeeks>
        </CalendarGrid>
      </Calendar>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (draft) onPick(draft)
        }}
      >
        <Field>
          <Input
            type="date"
            aria-label="Calendar date"
            required
            value={draft}
            onValueChange={setDraft}
            max="9999-12-31"
          />
          <FieldError render={<small role="alert" />} />
        </Field>
        <Button type="submit">Go</Button>
      </form>
    </>
  )
}
