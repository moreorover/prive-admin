import { IconPlus, IconArrowUpRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"
import { lazy, Suspense, useState, useEffect, type ComponentProps } from "react"

import type { Person } from "@/routes/-data/desk"

import Loader from "@/components/loader"
import { LoadError, RefreshState } from "@/components/page-state"

import type { ScheduleViewLevel } from "../-data/calendar-data"

import { ScheduleDay, QuickBook, type AppointmentData } from "./calendar-day"
import { CalendarTools } from "./calendar-tools"
import "./calendar.css"
const CreateAppointmentDialog = lazy(async () => ({
  default: (await import("@/components/appointments/create-appointment-dialog")).CreateAppointmentDialog,
}))

type OptionData = { items: { id: string; name: string }[] }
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
  onRetry,
  retrying,
  clientCustomersData,
  masterCustomersData,
  salonsData,
  createPending,
  createError,
  optionsPending,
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
  onRetry?: () => void
  retrying?: boolean
  clientCustomersData: OptionData | undefined
  masterCustomersData: OptionData | undefined
  salonsData: OptionData | undefined
  createPending: boolean
  createError?: string
  optionsPending?: boolean
  onViewChange: (view: ScheduleViewLevel) => void
  onDateChange: (date: string, view?: ScheduleViewLevel) => void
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
  const [salon, setSalon] = useState<Person>()
  const [stylist, setStylist] = useState<Person>()
  const openCreate = (key: string, time = "09:00") => {
    setDefaultStartsAt(key + " " + time + ":00")
    onCreateOpenChange(true)
  }
  const visits = appointmentsData ?? []
  const filtered = visits.filter(
    (a) => (!salon || a.salon?.id === salon.id) && (!stylist || a.master?.id === stylist.id),
  )
  const visitsByDay = groupByLocalDay(filtered)
  const day = dayjs(date)
  const { start, days, heading } = calendarRange(day, view)
  const [now, setNow] = useState(() => dayjs())
  useEffect(() => {
    const timer = setInterval(() => setNow(dayjs()), 60000)
    return () => clearInterval(timer)
  }, [])
  const today = now.format("YYYY-MM-DD")
  const count = filtered.length
  const unavailable = Boolean(error && !appointmentsData)
  const filterActive = !!(salon || stylist)
  return (
    <div className="opScreen calendar">
      <div className="pageHeading agendaTitle">
        <h1>Calendar</h1>
        <Button className="primary" disabled={loading || unavailable} onClick={() => openCreate(date)}>
          <IconPlus size={16} />
          New appointment
        </Button>
      </div>
      <CalendarTools
        date={date}
        view={view}
        today={today}
        heading={heading}
        visits={visits}
        salon={salon}
        stylist={stylist}
        setSalon={setSalon}
        setStylist={setStylist}
        onViewChange={onViewChange}
        onDateChange={onDateChange}
      />
      <CalendarSummary
        count={count}
        loading={loading}
        error={unavailable ? error : undefined}
        filterActive={filterActive}
        onClear={() => {
          setStylist(undefined)
          setSalon(undefined)
        }}
        view={view}
        date={date}
        openCreate={openCreate}
      />
      <ScheduleFailure retrying={retrying} error={error} cached={!!appointmentsData} onRetry={onRetry} />
      {!unavailable && (
        <div className="calendarGrid" data-view={view} aria-busy={loading}>
          {view === "month" && (
            <>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
                <strong key={label}>{label}</strong>
              ))}
              {(start.day() + 6) % 7 > 0 && <div className="monthOffset" data-days={(start.day() + 6) % 7} />}
            </>
          )}
          {days.map((d) => {
            const key = d.format("YYYY-MM-DD")
            return (
              <ScheduleDay
                key={key}
                d={d}
                view={view}
                selected={key === date}
                isToday={key === today}
                now={now}
                items={visitsByDay.get(key) ?? []}
                loading={loading}
                filterActive={filterActive}
                onBook={openCreate}
                onShowDay={() => onDateChange(key, "day")}
                onOpenAppointment={onOpenAppointment}
              />
            )
          })}
        </div>
      )}
      {createOpen && (
        <Suspense fallback={<Loader />}>
          <CreateAppointmentDialog
            open
            onOpenChange={onCreateOpenChange}
            defaultSalon={salon}
            defaultMaster={stylist}
            defaultStartsAt={defaultStartsAt}
            loading={createPending}
            error={createError}
            optionsPending={optionsPending}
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

function CalendarSummary({
  count,
  loading,
  error,
  filterActive,
  onClear,
  view,
  date,
  openCreate,
}: {
  count: number
  loading: boolean
  error?: string
  filterActive: boolean
  onClear: () => void
  view: ScheduleViewLevel
  date: string
  openCreate: (key: string, time?: string) => void
}) {
  return (
    <div className="agendaSummary">
      <span role="status">
        {loading
          ? "Loading appointments…"
          : error
            ? "Unavailable"
            : count === 1
              ? "1 appointment"
              : count + " appointments"}
      </span>
      {filterActive && <Button onClick={onClear}>Clear filters</Button>}
      {view === "day" && <QuickBook date={date} loading={loading || !!error} onBook={openCreate} />}
      <Link to="/appointments" search={{ date }}>
        Daily appointments <IconArrowUpRight size={14} />
      </Link>
    </div>
  )
}

function ScheduleFailure({
  error,
  cached,
  onRetry,
  retrying,
}: {
  error?: string
  cached: boolean
  onRetry?: () => void
  retrying?: boolean
}) {
  if (!error) return null
  if (cached) return <RefreshState resource="appointments" failed updating={retrying} onRetry={onRetry} />
  return <LoadError onRetry={onRetry}>Could not load appointments.</LoadError>
}
