"use client"

import { IconCalendarEvent, IconChevronLeft, IconChevronRight, IconPlus, IconSearch } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@ui-sdk/react/dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"

import { busyTimes, type Draft, type Visit, type Person } from "../-data/desk"
import { Choice } from "./desk-choice"
import { StartTimePicker } from "./preview-controls"
import "./ui-sdk-preview-page.css"
import "./preview-controls.css"

const key = "YYYY-MM-DD"
type Editor = {
  draft?: Draft
  change: (draft?: Draft) => void
  customers: Person[]
  masters: Person[]
  salons: Person[]
  search: string
  setSearch: (search: string) => void
  searching: boolean
  more: boolean
  error?: string
  pending: boolean
  submit: (draft: Draft) => void
}
type Filters = { text: string; staff: string; salon: string }
type Props = {
  date: string
  visits: Visit[]
  loading: boolean
  failed: boolean
  retry: () => void
  setDate: (date: string) => void
  filters: Filters
  setFilters: (filters: Filters) => void
  editor: Editor
}

function Booking({ date, visit, visits, editor }: { date: string; visit?: Visit; visits: Visit[]; editor: Editor }) {
  const { draft, change, pending } = editor
  const active = draft && draft.original?.id === visit?.id ? draft : undefined
  return (
    <Dialog
      open={!!active}
      onOpenChange={(open) =>
        change(open ? (visit ? { ...visit, original: visit } : { date, time: "", name: "" }) : undefined)
      }
    >
      <DialogTrigger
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
            <IconChevronRight size={16} />
          </>
        ) : (
          <>
            <IconPlus size={17} />
            New appointment
          </>
        )}
      </DialogTrigger>
      {active && (
        <DialogContent>
          <DialogTitle>{visit ? "Edit" : "New"} appointment</DialogTitle>
          <DialogDescription>{dayjs(date).format("dddd, D MMMM YYYY")}</DialogDescription>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (!pending) editor.submit(active)
            }}
          >
            <Field>
              <FieldLabel>Appointment name</FieldLabel>
              <Input
                required
                pattern=".*\S.*"
                value={active.name}
                onValueChange={(name) => change({ ...active, name })}
              />
            </Field>
            {visit ? (
              <div>
                Client: <strong>{visit.client.name}</strong>
                <br />
                Salon: {visit.salon.name}
              </div>
            ) : (
              <>
                <Field>
                  <FieldLabel>Client</FieldLabel>
                  <Choice
                    label="Client"
                    placeholder="Choose client"
                    value={active.client}
                    options={editor.customers}
                    remote={editor}
                    change={(client) => change({ ...active, client })}
                  />
                </Field>
                <Field>
                  <FieldLabel>Salon</FieldLabel>
                  <Choice
                    label="Salon"
                    placeholder="Choose salon"
                    value={active.salon}
                    options={editor.salons}
                    change={(salon) => change({ ...active, salon })}
                  />
                </Field>
              </>
            )}
            <Field>
              <FieldLabel>Stylist</FieldLabel>
              <Choice
                label="Stylist"
                placeholder="Choose stylist"
                value={active.master}
                options={editor.masters}
                change={(master) => change({ ...active, master })}
              />
            </Field>
            <StartTimePicker
              value={active.time}
              busy={busyTimes(active, visits)}
              onChange={(time) => change({ ...active, time })}
            />
            {editor.error && <div aria-live="polite">{editor.error}</div>}
            <footer>
              {visit && (
                <Button render={<a aria-label="View details" href={`/appointments/${encodeURIComponent(visit.id)}`} />}>
                  View details
                </Button>
              )}
              <DialogClose type="button" disabled={pending}>
                Cancel
              </DialogClose>
              <Button
                type="submit"
                className="primary"
                data-agent-confirm="Saves this appointment to the salon schedule"
                disabled={pending || !active.client || !active.salon || !active.master}
              >
                {pending ? "Saving…" : "Save appointment"}
              </Button>
            </footer>
          </form>
        </DialogContent>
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
  return (
    <>
      <div className="title">
        <h1>Appointments</h1>

        {!loading && !failed && <Booking date={date} editor={editor} visits={visits} />}
      </div>
      {failed ? (
        <div className="empty">
          Could not load appointments.<Button onClick={retry}>Retry</Button>
        </div>
      ) : loading ? (
        <div className="empty">Loading appointments…</div>
      ) : (
        <>
          <div className="dates">
            <IconCalendarEvent size={19} />
            <h2>{day.format("ddd, D MMM YYYY")}</h2>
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
                aria-label={d.format("ddd D") + " " + count + " appointments, " + d.format("MMMM YYYY")}
                onClick={() => setDate(d.format(key))}
              >
                <span>{d.format("ddd")}</span>
                <b>{d.date()}</b>
                <small>{count}</small>
                <svg aria-hidden="true" viewBox="0 0 100 3" preserveAspectRatio="none">
                  <rect width={(100 * count) / Math.max(1, ...counts.map((c) => c.count))} height="3" />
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
              <Booking key={v.id} visit={v} date={date} editor={editor} visits={visits} />
            ))}
            {!rows.length && (
              <div className="empty">
                {text || staff || salon ? (
                  <>
                    No matching appointments.
                    <Button onClick={() => setFilters({ text: "", staff: "", salon: "" })}>Clear filters</Button>
                  </>
                ) : (
                  "No appointments scheduled for this day."
                )}
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
