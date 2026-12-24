import { IconChevronLeft, IconChevronRight, IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"
import { lazy, Suspense, useState, useCallback, type ComponentProps } from "react"

import Loader from "@/components/loader"
import { Switcher } from "@/routes/-components/switcher"

import type { ScheduleViewLevel } from "../-data/calendar-data"

import "./calendar.css"
const CreateAppointmentDialog = lazy(async () => ({
  default: (await import("@/components/appointments/create-appointment-dialog")).CreateAppointmentDialog,
}))

type OptionData = { items: { id: string; name: string }[] }
type AppointmentData = {
  items: {
    id: string
    name: string
    startsAt: string | Date
    client?: { name: string } | null
  }[]
  totalCount: number
}

function groupByLocalDay(appointments: AppointmentData["items"]) {
  const days = new Map<string, AppointmentData["items"]>()
  for (const appointment of appointments) {
    const key = dayjs(appointment.startsAt).format("YYYY-MM-DD")
    const visits = days.get(key)
    if (visits) visits.push(appointment)
    else days.set(key, [appointment])
  }
  for (const visits of days.values()) visits.sort((a, b) => dayjs(a.startsAt).valueOf() - dayjs(b.startsAt).valueOf())
  return days
}

function calendarRange(day: dayjs.Dayjs, view: ScheduleViewLevel) {
  const start =
    view === "month" ? day.startOf("month") : view === "week" ? day.subtract((day.day() + 6) % 7, "day") : day
  const days = Array.from({ length: view === "month" ? day.daysInMonth() : view === "week" ? 7 : 1 }, (_, i) =>
    start.add(i, "day"),
  )
  const heading =
    view === "month"
      ? day.format("MMMM YYYY")
      : view === "week"
        ? start.format("D MMM") + " – " + start.add(6, "day").format("D MMM YYYY")
        : day.format("ddd, D MMM YYYY")
  return { start, days, heading }
}

export function CalendarPage({
  view,
  date,
  createOpen,
  clientSearch,
  masterSearch,
  appointmentsData,
  loading,
  error,
  clientCustomersData,
  masterCustomersData,
  salonsData,
  createPending,
  onViewChange,
  onDateChange,
  onCreateOpenChange,
  onClientSearchChange,
  onMasterSearchChange,
  onCreateAppointment,
  onOpenAppointment,
}: {
  view: ScheduleViewLevel
  date: string
  createOpen: boolean
  clientSearch: string
  masterSearch: string
  appointmentsData: AppointmentData["items"] | undefined
  loading: boolean
  error?: string
  clientCustomersData: OptionData | undefined
  masterCustomersData: OptionData | undefined
  salonsData: OptionData | undefined
  createPending: boolean
  onViewChange: (view: ScheduleViewLevel) => void
  onDateChange: (date: string) => void
  onCreateOpenChange: (open: boolean) => void
  onClientSearchChange: (search: string) => void
  onMasterSearchChange: (search: string) => void
  onCreateAppointment: ComponentProps<typeof CreateAppointmentDialog>["onCreate"]
  onOpenAppointment: (appointmentId: string) => void
}) {
  const [defaultStartsAt, setDefaultStartsAt] = useState<string | null>(null)
  const clientOptions = (clientCustomersData?.items ?? []).map((customer) => ({
    value: customer.id,
    label: customer.name,
  }))
  const masterOptions = (masterCustomersData?.items ?? []).map((customer) => ({
    value: customer.id,
    label: customer.name,
  }))
  const salonOptions = (salonsData?.items ?? []).map((salon) => ({ value: salon.id, label: salon.name }))
  const openCreate = useCallback(
    (startsAt: string | null) => {
      setDefaultStartsAt(startsAt)
      onCreateOpenChange(true)
    },
    [onCreateOpenChange],
  )

  const visitsByDay = groupByLocalDay(appointmentsData ?? [])
  const day = dayjs(date)
  const { start, days, heading } = calendarRange(day, view)
  const today = dayjs().format("YYYY-MM-DD")
  const go = (delta: number) => onDateChange(day.add(delta, view).format("YYYY-MM-DD"))
  return (
    <div className="opScreen calendar">
      <div className="title">
        <h1>Calendar</h1>
        <Button className="primary" onClick={() => openCreate(date + " 09:00:00")}>
          <IconPlus size={16} />
          New appointment
        </Button>
      </div>
      <div className="opBetween">
        <div className="opRow">
          <Button aria-label={"Previous " + view} onClick={() => go(-1)}>
            <IconChevronLeft size={16} />
          </Button>
          <h2>{heading}</h2>
          <Button aria-label={"Next " + view} onClick={() => go(1)}>
            <IconChevronRight size={16} />
          </Button>
        </div>
        <div className="opRow">
          <Button onClick={() => onDateChange(today)}>Today</Button>
          <Input
            aria-label="Calendar date"
            type="date"
            value={date}
            onValueChange={(v) => {
              if (v && dayjs(v).format("YYYY-MM-DD") === v) onDateChange(v)
            }}
          />
        </div>
        <Switcher
          label="Calendar view"
          data={["Month", "Week", "Day"].map((label) => ({ label, value: label.toLowerCase() }))}
          value={view}
          onChange={(v) => onViewChange(v as ScheduleViewLevel)}
        />
      </div>
      <div className="opBetween">
        <span className="opMuted" role="status">
          {loading
            ? "Loading appointments…"
            : appointmentsData?.length === 1
              ? "1 appointment"
              : (appointmentsData?.length ?? 0) + " appointments"}
        </span>
        <Link to="/appointments" search={{ date }}>
          Open daily appointments
        </Link>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <div className="calendarGrid" data-view={view} aria-busy={loading}>
          {view === "month" &&
            ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => <strong key={label}>{label}</strong>)}
          {view === "month" && Array.from({ length: (start.day() + 6) % 7 }, (_, i) => <i key={i} />)}
          {days.map((d) => {
            const key = d.format("YYYY-MM-DD")
            const visits = visitsByDay.get(key) ?? []
            return (
              <div key={key} className="calendarDay" data-today={key === today} data-selected={key === date}>
                <Button
                  className="dayHeading"
                  disabled={loading}
                  aria-label={d.format("ddd D") + " · Book on " + key}
                  onClick={() => openCreate(key + " 09:00:00")}
                >
                  <time>{d.format("ddd D")}</time>
                  <IconPlus size={14} />
                </Button>
                {visits.map((a) => (
                  <Button className="calendarEvent" key={a.id} onClick={() => onOpenAppointment(a.id)}>
                    <time>{dayjs(a.startsAt).format("HH:mm")}</time>
                    <span>
                      {a.client?.name ?? a.name}
                      {a.client && <small>{a.name}</small>}
                    </span>
                  </Button>
                ))}
                {view !== "month" &&
                  Array.from({ length: 20 }, (_, i) => {
                    const time = d
                      .hour(9 + Math.floor(i / 2))
                      .minute((i % 2) * 30)
                      .format("HH:mm")
                    return (
                      <Button
                        className="calendarSlot"
                        disabled={loading}
                        key={time}
                        aria-label={"Book " + key + " at " + time}
                        onClick={() => openCreate(key + " " + time)}
                      >
                        {time}
                      </Button>
                    )
                  })}
              </div>
            )
          })}
        </div>
      )}
      {createOpen && (
        <Suspense fallback={<Loader />}>
          <CreateAppointmentDialog
            open
            onOpenChange={onCreateOpenChange}
            defaultStartsAt={defaultStartsAt}
            loading={createPending}
            onCreate={onCreateAppointment}
            clientOptions={clientOptions}
            masterOptions={masterOptions}
            salonOptions={salonOptions}
            clientSearch={clientSearch}
            masterSearch={masterSearch}
            onClientSearchChange={onClientSearchChange}
            onMasterSearchChange={onMasterSearchChange}
          />
        </Suspense>
      )}
    </div>
  )
}
