import { IconPencil, IconCalendarEvent } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"

import type { HairAssignedRow } from "@/components/hair-assigned/row"
import type { TransactionFormSubmit } from "@/components/transactions/transaction-form-data"

import { clickableRow, pageTouch } from "@/lib/clickable-row"
import { BackLink } from "@/routes/-components/back-link"

import type { useAppointmentDetailData } from "../-data/appointment-detail-data"
import type { AppointmentTotals } from "../../-data/appointment-finance-data"

import { DeskNavigation } from "../../../-components/preview-controls"
import { AppointmentDialogs } from "./appointment-dialogs"
import { AppointmentNotesCard } from "./appointment-notes-card"
import { AppointmentPeopleSection, CustomerLink } from "./appointment-people-section"
import { DetailLedger } from "./detail-ledger"
import "./appointment-detail.css"

type AppointmentDetailData = Omit<ReturnType<typeof useAppointmentDetailData>, "pageQueries">
export type Customer = { id: string; name: string }
export type DetailPanel =
  | { kind: "master" | "people" | "edit" | "assign" }
  | { kind: "newTx" }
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
  onRemovePersonnel: (personnelId: string) => void
  onLinkPersonnel: (values: { appointmentId: string; personnelIds: string[] }) => void
}
export function AppointmentDetailPage(props: DetailProps) {
  const {
    detailData: { appointment: a },
    isAdmin,
    onPanel,
    panel,
  } = props
  const start = dayjs(a?.startsAt)
  return (
    <div {...pageTouch} className="desk">
      <DeskNavigation isAdmin={isAdmin} />
      <main aria-label="Appointments">
        <section className="details">
          <div className="visitHeading">
            <BackLink fallback={<Link to="/appointments" search={a ? { date: start.format("YYYY-MM-DD") } : {}} />}>
              Appointments
            </BackLink>
            <div className="visitTitle">
              <h1 role={a ? undefined : "alert"}>{a?.name ?? "Appointment unavailable"}</h1>
              {a && (
                <div className="visitDate">
                  <IconCalendarEvent size={19} />
                  <time dateTime={start.toISOString()}>
                    {start.format("dddd, D MMMM YYYY")} · {start.format("HH:mm")}
                  </time>
                </div>
              )}
            </div>
            {a && (
              <Button className="primary" onClick={() => onPanel({ kind: "edit" })}>
                <IconPencil size={15} />
                Edit appointment
              </Button>
            )}
          </div>
          {a && (
            <>
              <div className="visitBody">
                <dl className="visitSummary" aria-label="Appointment details">
                  <div {...clickableRow} data-return-row="client">
                    <dt>Client</dt>
                    <dd>
                      <CustomerLink primary appointmentId={a.id} customer={a.client} />
                    </dd>
                  </div>
                  <div>
                    <dt>Salon</dt>
                    <dd>{a.salon.name}</dd>
                  </div>
                  <AppointmentPeopleSection appointment={a} onPanel={onPanel} />
                </dl>
                <div className="visitRecords">
                  <DetailLedger {...props} />
                  <AppointmentNotesCard notes={a.notes} />
                </div>
              </div>
              {panel && <AppointmentDialogs key={panel.kind} {...props} panel={panel} appointment={a} />}
            </>
          )}
        </section>
      </main>
    </div>
  )
}
