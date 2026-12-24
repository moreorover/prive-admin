import { IconScissors, IconArrowLeft, IconPencil, IconCalendarEvent, IconMapPin } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"

import type { HairAssignedRow } from "@/components/hair-assigned/row"
import type { TransactionFormSubmit } from "@/components/transactions/transaction-form-data"

import type { useAppointmentDetailData } from "../-data/appointment-detail-data"
import type { AppointmentTotals } from "../../-data/appointment-finance-data"

import { DeskNavigation } from "../../../-components/preview-controls"
import { AppointmentDialogs } from "./appointment-dialogs"
import { AppointmentNotesCard } from "./appointment-notes-card"
import { AppointmentPeopleSection, CustomerLink } from "./appointment-people-section"
import { DetailLedger } from "./detail-ledger"
import "../../../-components/ui-sdk-preview-page.css"
import "../../../-components/preview-controls.css"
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
  transactionsPage: number
  hairAssignedPage: number
  onTransactionsPageChange: (page: number) => void
  onHairAssignedPageChange: (page: number) => void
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
  const start = dayjs(a?.startsAt)
  return (
    <div className="desk">
      <DeskNavigation isAdmin={isAdmin} />
      <main>
        <header>
          <IconScissors size={21} />
          <b>Privé</b>
          <span>Appointments</span>
          <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
        </header>
        <section className="details">
          <a href={a ? "/appointments?date=" + start.format("YYYY-MM-DD") : "/appointments"}>
            <IconArrowLeft size={15} />
            Appointments
          </a>
          {a ? (
            <>
              <div className="title">
                <div>
                  <h1>{a.name}</h1>
                  <div className="facts">
                    <CustomerLink customer={a.client} />
                    <span>
                      <IconCalendarEvent size={16} />
                      {start.format("ddd, D MMM YYYY · HH:mm")}
                    </span>
                    <span>
                      <IconMapPin size={16} />
                      {a.salon.name}
                    </span>
                  </div>
                </div>
                <Button onClick={() => onPanel({ kind: "edit" })}>
                  <IconPencil size={15} />
                  Edit appointment
                </Button>
              </div>
              <div className="detailGrid">
                <div>
                  <AppointmentPeopleSection appointment={a} onPanel={onPanel} />
                  <AppointmentNotesCard notes={a.notes} />
                </div>
                <DetailLedger {...props} />
              </div>
              {panel && <AppointmentDialogs key={panel.kind} {...props} panel={panel} appointment={a} />}
            </>
          ) : (
            <h1>Appointment unavailable</h1>
          )}
        </section>
      </main>
    </div>
  )
}
