import { IconChevronLeft, IconChevronRight, IconChevronDown } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from "@ui-sdk/react/popover"
import dayjs from "dayjs"
import { lazy, Suspense, useState } from "react"

import type { Person } from "@/routes/-data/desk"

import Loader from "@/components/loader"
import { Choice } from "@/routes/-components/desk-choice"
import { Switcher } from "@/routes/-components/switcher"

import type { ScheduleViewLevel } from "../-data/calendar-data"
import type { AppointmentData } from "./calendar-day"

const views = ["Day", "Week", "Month"].map((name) => ({ id: name.toLowerCase(), name }))

const DateJump = lazy(() => import("./calendar-jump"))

function ScheduleFilter({
  label,
  people,
  value,
  change,
}: {
  label: string
  people: (Person | null | undefined)[]
  value?: Person
  change: (item?: Person) => void
}) {
  const options = people.filter((item): item is Person => !!item).sort((a, b) => a.name.localeCompare(b.name))
  const all = { id: "all", name: label }
  return (
    <Choice
      label={label}
      value={value ?? all}
      placeholder={label}
      options={[all, ...options, ...(value ? [value] : [])]}
      change={(item) => change(item.id === all.id ? undefined : item)}
    />
  )
}

export function CalendarTools({
  date,
  today,
  view,
  heading,
  visits,
  salon,
  stylist,
  setSalon,
  setStylist,
  onDateChange,
  onViewChange,
}: {
  date: string
  today: string
  heading: string
  view: ScheduleViewLevel
  visits: AppointmentData["items"]
  salon?: Person
  stylist?: Person
  setSalon: (v?: Person) => void
  setStylist: (v?: Person) => void
  onDateChange: (date: string) => void
  onViewChange: (view: ScheduleViewLevel) => void
}) {
  const [picker, setPicker] = useState(false)
  const go = (delta: number) => onDateChange(dayjs(date).add(delta, view).format("YYYY-MM-DD"))
  return (
    <div className="agendaTools">
      <div className="dateNav">
        <Button onClick={() => onDateChange(today)}>Today</Button>
        <Button aria-label={"Previous " + view} onClick={() => go(-1)}>
          <IconChevronLeft size={16} />
        </Button>
        <Button aria-label={"Next " + view} onClick={() => go(1)}>
          <IconChevronRight size={16} />
        </Button>
        <Popover open={picker} onOpenChange={setPicker}>
          <PopoverTrigger className="dateAnchor" aria-label={"Calendar date, " + heading}>
            <span aria-live="polite">{heading}</span>
            <IconChevronDown size={15} />
          </PopoverTrigger>
          <PopoverContent className="jumpPanel" align="start" sideOffset={6}>
            <PopoverTitle>Go to date</PopoverTitle>
            {picker && (
              <Suspense fallback={<Loader />}>
                <DateJump
                  date={date}
                  onPick={(next) => {
                    setPicker(false)
                    onDateChange(next)
                  }}
                />
              </Suspense>
            )}
          </PopoverContent>
        </Popover>
      </div>
      <div className="agendaFilters">
        <ScheduleFilter label="All salons" value={salon} change={setSalon} people={visits.map((a) => a.salon)} />
        <ScheduleFilter label="All stylists" value={stylist} change={setStylist} people={visits.map((a) => a.master)} />
      </div>
      <div className="viewPicker">
        <Choice
          label="Calendar view"
          placeholder="View"
          options={views}
          value={views.find((v) => v.id === view)}
          change={(v) => onViewChange(v.id as ScheduleViewLevel)}
        />
      </div>
      <Switcher
        label="Calendar view"
        data={views.map(({ id, name }) => ({ value: id, label: name }))}
        value={view}
        onChange={(v) => onViewChange(v as ScheduleViewLevel)}
      />
    </div>
  )
}
