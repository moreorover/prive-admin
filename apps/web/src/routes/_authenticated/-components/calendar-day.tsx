import { IconClock, IconPlus, IconCalendarEvent, IconChevronRight } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from "@ui-sdk/react/popover"
import dayjs from "dayjs"
import { Fragment, useState } from "react"

import type { Person } from "@/routes/-data/desk"

import { rowTouch } from "@/lib/clickable-row"

import type { ScheduleViewLevel } from "../-data/calendar-data"

export type AppointmentData = {
  items: {
    id: string
    name: string
    startsAt: string | Date
    master?: Person | null
    salon?: Person | null
    client?: { name: string } | null
  }[]
  totalCount: number
}

const times = Array.from(
  { length: 20 },
  (_, i) => String(9 + Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"),
)
export function QuickBook({
  date,
  loading,
  onBook,
}: {
  date: string
  loading: boolean
  onBook: (date: string, time: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger disabled={loading} aria-label={"Book on " + date}>
        <IconClock size={15} />
        Book at time
      </PopoverTrigger>
      <PopoverContent className="slots" sideOffset={4} align="end">
        <PopoverTitle>Start time · {dayjs(date).format("ddd D MMM")}</PopoverTitle>
        <p>Suggested times only. Check the stylist’s schedule.</p>
        <div>
          {open &&
            times.map((time) => (
              <Button
                key={time}
                aria-label={"Book " + date + " at " + time}
                onClick={() => {
                  setOpen(false)
                  onBook(date, time)
                }}
              >
                {time}
              </Button>
            ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function ScheduleDay({
  d,
  view,
  selected,
  isToday,
  now,
  items,
  loading,
  filterActive,
  onBook,
  onShowDay,
  onOpenAppointment,
}: {
  d: dayjs.Dayjs
  view: ScheduleViewLevel
  selected: boolean
  isToday: boolean
  now: dayjs.Dayjs
  items: AppointmentData["items"]
  loading: boolean
  filterActive: boolean
  onBook: (date: string, time?: string) => void
  onShowDay: () => void
  onOpenAppointment: (id: string) => void
}) {
  const key = d.format("YYYY-MM-DD")
  const next = isToday && view !== "month" ? items.filter((a) => dayjs(a.startsAt).isBefore(now)).length : -1
  const title = d.format("ddd, D MMM")
  return (
    <div className="scheduleDay" data-today={isToday} data-selected={selected}>
      {view !== "day" && (
        <div className="dayBar">
          <Button
            className="dayNumber"
            aria-label={"Show " + title + " · " + items.length + " appointments"}
            onClick={onShowDay}
          >
            {view === "month" ? d.date() : title}
            {items.length > 0 && <small>{items.length}</small>}
          </Button>
          {view === "month" ? (
            <Button className="monthAdd" aria-label={"Book on " + key} onClick={() => onBook(key)}>
              <IconPlus size={15} />
            </Button>
          ) : (
            <QuickBook date={key} loading={loading} onBook={onBook} />
          )}
        </div>
      )}
      {view === "day" && items.length > 0 && (
        <div className="agendaColumns">
          <span>Start</span>
          <span>Customer</span>
          <span>Appointment</span>
          <span>Stylist</span>
          <span>Salon</span>
        </div>
      )}
      {!loading && view !== "month" && items.length === 0 && (
        <EmptyDay view={view} title={title} filterActive={filterActive} />
      )}
      <VisitRows items={items} now={now} next={next} onOpenAppointment={onOpenAppointment} />
    </div>
  )
}
function VisitRows({
  items,
  now,
  next,
  onOpenAppointment,
}: {
  items: AppointmentData["items"]
  now: dayjs.Dayjs
  next: number
  onOpenAppointment: (id: string) => void
}) {
  return (
    <>
      {items.map((a, i) => (
        <Fragment key={a.id}>
          {i === next && (
            <div className="nowLine">
              <time>{now.format("HH:mm")}</time>Now
            </div>
          )}
          <Button
            {...rowTouch}
            data-return-row={a.id}
            className="calendarEvent"
            onClick={() => onOpenAppointment(a.id)}
          >
            <time>{dayjs(a.startsAt).format("HH:mm")}</time>
            <b>{a.client?.name ?? a.name}</b>
            <span>{a.client ? a.name : ""}</span>
            <span>{a.master?.name ?? "—"}</span>
            <span>{a.salon?.name ?? "—"}</span>
            <IconChevronRight size={15} />
          </Button>
        </Fragment>
      ))}
      {next === items.length && next > 0 && (
        <div className="nowLine">
          <time>{now.format("HH:mm")}</time>Now
        </div>
      )}
    </>
  )
}

function EmptyDay({ view, title, filterActive }: { view: ScheduleViewLevel; title: string; filterActive: boolean }) {
  return (
    <div className="noVisits">
      {view === "day" && <IconCalendarEvent size={28} stroke={1.5} />}
      <b>{filterActive ? "No matching appointments" : "No appointments"}</b>
      {view === "day" && (
        <span>
          {filterActive
            ? "Clear the filters or choose a different date."
            : "Choose a start time or create an appointment for " + title + "."}
        </span>
      )}
    </div>
  )
}
