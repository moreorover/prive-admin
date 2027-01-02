import { IconPlus, IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"
import { useState } from "react"

import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { FormActions } from "@/routes/-components/form-actions"
import { FormField } from "@/routes/-components/form-field"
import { StartTimePicker } from "@/routes/-components/start-time-picker"

import type { CustomerAppointmentRole } from "../-data/appointments-data"
import type { Person, Visit } from "../../../../-data/desk"

import { PAGE_SIZE } from "../-data/appointments-data"
import { SearchBox, Pages } from "../../-components/customer-controls"
import { Editor } from "../../-components/customer-dialogs"
import { ChoiceField } from "../../../../-components/desk-choice"

type AppointmentRow = { id: string; name: string; startsAt: string | Date; role: CustomerAppointmentRole }
type OptionData = { items: { id: string; name: string }[] }

type Props = {
  date: string
  onDate: (value: string) => void
  visits?: Visit[]
  error?: string
  customerId: string
  page: number
  searchValue: string
  data: { items: AppointmentRow[]; totalCount: number } | undefined
  createDialogOpen: boolean
  masterSearch: string
  masterCustomersData: OptionData | undefined
  salonsData: OptionData | undefined
  createPending: boolean
  onCreateAppointment: (values: {
    name: string
    startsAt: string
    clientId: string
    masterId: string
    salonId: string
  }) => void
  onCreateDialogOpenChange: (open: boolean) => void
  onMasterSearchChange: (search: string) => void
  onSearchChange: (search: string) => void
  onPageChange: (page: number) => void
}
export function CustomerAppointmentsPage(props: Props) {
  const { page, searchValue, onSearchChange, onPageChange, onCreateDialogOpenChange, createDialogOpen, data } = props
  return (
    <>
      <div className="customerTools">
        <SearchBox placeholder="Search" resource="appointments" value={searchValue} change={onSearchChange} />
        <Button className="primary" onClick={() => onCreateDialogOpenChange(true)}>
          <IconPlus size={15} />
          New appointment
        </Button>
      </div>
      {data?.items.length ? (
        <table className="visitHistory" aria-label="Customer appointments">
          <thead>
            <tr>
              <th scope="col">Date &amp; time</th>
              <th scope="col">Appointment</th>
              <th scope="col">Role</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((a) => (
              <tr key={a.id} {...clickableRow} data-return-row={a.id}>
                <td>{dayjs(a.startsAt).format("D MMM YYYY · HH:mm")}</td>
                <th scope="row">
                  <Link data-row-action="" to="/appointments/$appointmentId" params={{ appointmentId: a.id }}>
                    {a.name}
                    <IconChevronRight aria-hidden size={15} />
                  </Link>
                </th>
                <td>{a.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState>{searchValue.trim() ? "No appointments match your search." : "No appointments yet."}</EmptyState>
      )}
      <Pages count={data?.totalCount ?? 0} page={page} size={PAGE_SIZE} change={onPageChange} />
      {createDialogOpen && <NewAppointment {...props} />}
    </>
  )
}
function NewAppointment({
  date,
  onDate,
  visits,
  error,
  customerId,
  createPending,
  masterSearch,
  onMasterSearchChange,
  onCreateDialogOpenChange,
  masterCustomersData,
  salonsData,
  onCreateAppointment,
}: Props) {
  const [name, setName] = useState("")
  const [time, setTime] = useState(() => dayjs().add(1, "hour").format("HH:00"))
  const [master, setMaster] = useState<Person>()
  const [salon, setSalon] = useState<Person>()
  const close = () => onCreateDialogOpenChange(false)
  const busy = new Set(visits?.filter((v) => v.date === date && v.master.id === master?.id).map((v) => v.time))
  const stamp = date + "T" + time
  const start = dayjs(stamp)
  const valid = visits && master && salon && name.trim() && validStart(start, stamp) && !busy.has(time)
  return (
    <Editor
      title="New appointment"
      description="Book this customer as the client."
      error={error}
      pending={createPending}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (valid && master && salon && !createPending)
            onCreateAppointment({
              name: name.trim(),
              startsAt: start.toISOString(),
              clientId: customerId,
              masterId: master.id,
              salonId: salon.id,
            })
        }}
      >
        <FormField label="Appointment name" error={name && !name.trim() ? "Appointment name is required" : undefined}>
          <Input name="title" value={name} onValueChange={setName} required />
        </FormField>
        <ChoiceField
          label="Master"
          placeholder="Select master"
          options={masterCustomersData?.items ?? []}
          value={master}
          change={setMaster}
          remote={{
            resource: "master",
            search: masterSearch,
            setSearch: onMasterSearchChange,
            searching: !masterCustomersData,
            more: masterCustomersData?.items.length === 100,
          }}
        />
        <ChoiceField
          label="Salon"
          placeholder="Select salon"
          value={salon}
          change={setSalon}
          options={salonsData?.items ?? []}
        />
        <FormField label="Date" error={!date ? "Date is required" : undefined}>
          <Input type="date" name="date" required value={date} onValueChange={onDate} />
        </FormField>
        <StartTimePicker busy={busy} value={time} onChange={setTime} />

        {!error && [visits, masterCustomersData, salonsData].some((data) => !data) && (
          <span role="status">Loading booking options…</span>
        )}
        <FormActions pending={createPending} disabled={!valid} label="Create appointment" onClose={close} />
      </form>
    </Editor>
  )
}

function validStart(start: dayjs.Dayjs, stamp: string) {
  return start.isValid() && start.format("YYYY-MM-DDTHH:mm") === stamp
}
