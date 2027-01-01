import { IconArrowLeft, IconPencil, IconCalendarEvent } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"
import { useEffect, useRef } from "react"

import type { HairAssignedRow } from "@/components/hair-assigned/row"
import type { TransactionFormSubmit } from "@/components/transactions/transaction-form-data"

import type { useAppointmentDetailData } from "../-data/appointment-detail-data"
import type { AppointmentTotals } from "../../-data/appointment-finance-data"

import { DeskNavigation } from "../../../-components/preview-controls"
import { AppointmentDialogs, AppointmentEditor } from "./appointment-dialogs"
import { useAppointmentLayout } from "./appointment-layout-preview"
import { AppointmentNotesCard } from "./appointment-notes-card"
import { AppointmentPeopleSection, CustomerLink } from "./appointment-people-section"
import { DetailLedger } from "./detail-ledger"
import "./appointment-detail.css"

type AppointmentDetailData = ReturnType<typeof useAppointmentDetailData>
export type Customer = { id: string; name: string }
export type DetailPanel =
  | { kind: "master" | "people" | "edit" | "assign" }
  | { kind: "newTx"; customer: Customer }
  | { kind: "editTx" | "deleteTx"; row: AppointmentDetailData["txRows"][number] }
  | { kind: "editHair" | "deleteHair"; row: HairAssignedRow }
export type DetailProps = {
  isAdmin: boolean
  panel: DetailPanel | null
  onPanel: (next: DetailPanel | null) => void
  pending: boolean
  error?: string
  availabilityMessage?: string
  conflicts?: Set<string>
  busy?: Set<string>
  onDateChange?: (date: string) => void
  search: string
  onSearch: (value: string) => void
  options?: Customer[]
  optionsError: boolean
  financeTotals?: AppointmentTotals
  detailData: AppointmentDetailData
  onCreateHairAssigned: (values: { appointmentId: string; clientId: string; hairOrderId: string }) => void
  onUpdateHairAssigned: (values: { id: string; weightInGrams: number; soldFor: number }) => void
  onDeleteHairAssigned: (id: string) => void
  onCreateTransaction: (values: TransactionFormSubmit & { appointmentId: string; customerId: string }) => void
  onUpdateTransaction: (values: TransactionFormSubmit & { id: string }) => void
  onDeleteTransaction: (id: string) => void
  onUpdateAppointment: (values: { id: string; name: string; startsAt: string }) => void
  onUpdateMaster: (values: { id: string; masterId: string }) => void
  onLinkPersonnel: (values: { appointmentId: string; personnelIds: string[] }) => void
}
export function AppointmentDetailPage(props: DetailProps) {
  const {
    detailData: { appointment: a },
    isAdmin,
    onPanel,
    panel,
  } = props
  const { layout, switcher } = useAppointmentLayout()
  const editing = layout === "interactive" && panel?.kind === "edit"
  const editor = useRef<HTMLDivElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!editing) return
    const trigger = editButton.current
    editor.current?.querySelector<HTMLInputElement>('input[name="title"]')?.focus()
    return () => trigger?.focus()
  }, [editing])
  const summary = a && (
    <dl inert={editing} className="visitSummary" aria-label="Appointment details">
      <div>
        <dt>Client</dt>
        <dd>
          <CustomerLink customer={a.client} />
        </dd>
      </div>
      <div>
        <dt>Salon</dt>
        <dd>{a.salon.name}</dd>
      </div>
      <AppointmentPeopleSection appointment={a} onPanel={onPanel} />
    </dl>
  )
  const start = dayjs(a?.startsAt)
  return (
    <div className="desk">
      <DeskNavigation isAdmin={isAdmin} />
      <main aria-label="Appointments">
        <section className="details" data-layout={layout}>
          <div className="visitHeading" inert={editing}>
            <Link to="/appointments" search={a ? { date: start.format("YYYY-MM-DD") } : {}}>
              <IconArrowLeft size={15} />
              Appointments
            </Link>
            {a && switcher}
            <div className="visitTitle">
              <h1>{a?.name ?? "Appointment unavailable"}</h1>
              {a && (
                <div className="visitDate">
                  <IconCalendarEvent size={19} />
                  <time dateTime={start.toISOString()}>
                    {start.format(layout === "classic" ? "dddd, D MMMM YYYY" : "ddd, D MMM YYYY")} ·{" "}
                    {start.format("HH:mm")}
                  </time>
                </div>
              )}
            </div>
            {a && (
              <Button ref={editButton} className="primary" onClick={() => onPanel({ kind: "edit" })}>
                <IconPencil size={15} />
                Edit appointment
              </Button>
            )}
          </div>
          {a && (
            <>
              <div className="visitBody">
                {editing && (
                  <div ref={editor} className="visitEditor">
                    {props.error && <p role="alert">{props.error}</p>}
                    <AppointmentEditor {...props} appointment={a} />
                  </div>
                )}
                {summary}
                <div className="visitRecords" inert={editing}>
                  <DetailLedger {...props} financial={layout === "financial"} />
                  <AppointmentNotesCard notes={a.notes} />
                </div>
              </div>
              {panel && !editing && <AppointmentDialogs key={panel.kind} {...props} panel={panel} appointment={a} />}
            </>
          )}
        </section>
      </main>
    </div>
  )
}
