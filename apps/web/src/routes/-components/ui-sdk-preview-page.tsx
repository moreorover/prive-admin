"use client"
import { IconCalendarEvent, IconChevronLeft, IconChevronRight, IconPlus, IconSearch } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Dialog, DialogTrigger } from "@ui-sdk/react/dialog"
import { Field } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"
import { lazy, Suspense } from "react"

import Loader from "@/components/loader"
import { EmptyState, LoadError } from "@/components/page-state"
import { selectableRow } from "@/lib/clickable-row"

import type { Visit } from "../-data/desk"
import type { Editor } from "./booking-editor"

import { Choice } from "./desk-choice"

const BookingEditor = lazy(() => import("./booking-editor"))

const key = "YYYY-MM-DD"
type Filters = { text: string; staff: string; salon: string }
type Props = {
  date: string
  visits: Visit[]
  loading: boolean
  failed: boolean
  stale?: boolean
  retry: () => void
  setDate: (date: string) => void
  filters: Filters
  setFilters: (filters: Filters) => void
  editor: Editor
}

function Booking({ date, visit, visits, editor }: { date: string; visit?: Visit; visits: Visit[]; editor: Editor }) {
  const { draft, change } = editor
  const active = draft && draft.original?.id === visit?.id ? draft : undefined
  return (
    <Dialog
      open={!!active}
      onOpenChange={(open) =>
        change(open ? (visit ? { ...visit, original: visit } : { date, time: "", name: "" }) : undefined)
      }
    >
      <DialogTrigger
        data-row-action={visit ? "" : undefined}
        className={visit ? "visit" : "primary"}
        aria-label={
          visit
            ? `Edit ${visit.client.name} at ${visit.time}, ${visit.name}, ${visit.master.name}, ${visit.salon.name}`
            : "New appointment"
        }
      >
        {visit ? (
          <>
            <time>{visit.time}</time>
            <strong>{visit.client.name}</strong>
            <span className="service">{visit.name}</span>
            <span className="stylist">{visit.master.name}</span>
            <span className="salon">{visit.salon.name}</span>
          </>
        ) : (
          <>
            <IconPlus size={17} />
            New appointment
          </>
        )}
      </DialogTrigger>
      {active && (
        <Suspense fallback={<Loader />}>
          <BookingEditor active={active} visits={visits} editor={editor} />
        </Suspense>
      )}
    </Dialog>
  )
}

export function UiSdkPreviewPage({
  date,
  visits,
  setDate,
  loading,
  failed,
  stale,
  retry,
  editor,
  filters,
  setFilters,
}: Props) {
  const { text, staff, salon } = filters
  const day = dayjs(date)
  const monday = day.subtract((day.day() + 6) % 7, "day")
  const filtered = visits.filter(
    (v) =>
      (!staff || v.master.id === staff) &&
      (!salon || v.salon.id === salon) &&
      [v.client.name, v.name].some((s) => s.toLowerCase().includes(text.trim().toLowerCase())),
  )
  const rows = filtered.filter((v) => v.date === date)
  const stylists = [{ id: "all", name: "All stylists" }, ...visits.map((v) => v.master)]
  const salons = [{ id: "all", name: "All salons" }, ...visits.map((v) => v.salon)]
  const counts = Array.from({ length: 7 }, (_, i) => {
    const d = monday.add(i, "day")
    return { d, count: filtered.filter((v) => v.date === d.format(key)).length }
  })
  const peak = Math.max(1, ...counts.map((c) => c.count))
  return (
    <div className="bookingList">
      <div className="pageHeading bookingTitle">
        <h1>Appointments</h1>

        {!loading && !failed && <Booking date={date} editor={editor} visits={visits} />}
      </div>
      {stale && (
        <LoadError compact onRetry={retry}>
          Could not update appointments. Showing previously loaded data.
        </LoadError>
      )}
      {failed ? (
        <LoadError onRetry={retry}>Could not load appointments.</LoadError>
      ) : loading ? (
        <Loader label="Loading appointments…" />
      ) : (
        <>
          <div className="dates">
            <h2 className="bookingDate">
              <span>
                <IconCalendarEvent size={19} />
                {day.format("ddd, D MMM YYYY")}
              </span>
              <Input
                aria-label="Appointment date"
                type="date"
                value={date}
                onValueChange={(next) => {
                  if (next && dayjs(next).isValid()) setDate(next)
                }}
              />
            </h2>
            <Button onClick={() => setDate(dayjs().format(key))}>Today</Button>
            <Button aria-label="Previous week" onClick={() => setDate(day.subtract(7, "day").format(key))}>
              <IconChevronLeft size={16} />
            </Button>
            <Button aria-label="Next week" onClick={() => setDate(day.add(7, "day").format(key))}>
              <IconChevronRight size={16} />
            </Button>
          </div>
          <div className="week">
            {counts.map(({ d, count }) => (
              <Button
                key={d.format(key)}
                aria-pressed={date === d.format(key)}
                aria-description={d.format("dddd D MMMM YYYY") + ", " + count + " appointments"}
                onClick={() => setDate(d.format(key))}
              >
                <span>{d.format("ddd")}</span> <b>{d.date()}</b> <small>{count}</small>
                <svg aria-hidden="true" viewBox="0 0 100 3" preserveAspectRatio="none">
                  <rect width={(100 * count) / peak} height="3" />
                </svg>
              </Button>
            ))}
          </div>
          <div className="filters">
            <Field>
              <IconSearch size={16} />
              <Input
                aria-label="Search appointments"
                type="search"
                placeholder="Search clients or appointments"
                value={text}
                onValueChange={(value) => setFilters({ ...filters, text: value })}
              />
            </Field>

            <Choice
              label="Filter by stylist"
              placeholder="All stylists"
              options={stylists}
              value={stylists.find((o) => o.id === staff)}
              change={(o) => setFilters({ ...filters, staff: o.id === "all" ? "" : o.id })}
            />
            <Choice
              label="Filter by salon"
              placeholder="All salons"
              options={salons}
              value={salons.find((o) => o.id === salon)}
              change={(o) => setFilters({ ...filters, salon: o.id === "all" ? "" : o.id })}
            />
            <span aria-live="polite">
              {rows.length} of {visits.filter((v) => v.date === date).length}
            </span>
          </div>
          <div className="schedule">
            <div className="columns">
              <span>Time</span>
              <span>Client</span>
              <span>Appointment</span>
              <span>Stylist</span>
              <span>Salon</span>
            </div>
            {rows.map((v) => (
              <div key={v.id} data-return-row={v.id} {...selectableRow} className="bookingRow">
                <Booking visit={v} date={date} editor={editor} visits={visits} />
                <Link
                  to="/appointments/$appointmentId"
                  params={{ appointmentId: v.id }}
                  aria-label={`View details for ${v.client.name} at ${v.time}`}
                  title="View details"
                >
                  <IconChevronRight size={16} />
                </Link>
              </div>
            ))}
            {!rows.length && (
              <EmptyState>
                {text || staff || salon ? (
                  <>
                    No matching appointments.
                    <Button onClick={() => setFilters({ text: "", staff: "", salon: "" })}>Clear filters</Button>
                  </>
                ) : (
                  "No appointments scheduled for this day."
                )}
              </EmptyState>
            )}
          </div>
        </>
      )}
    </div>
  )
}
