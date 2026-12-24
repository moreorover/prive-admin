import { IconPlus, IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"
import { useState } from "react"

import { FormActions } from "@/routes/-components/form-actions"
import { StartTimePicker } from "@/routes/-components/start-time-picker"

import type { CustomerAppointmentRole } from "../-data/appointments-data"
import type { Person, Visit } from "../../../../-data/desk"

import { PAGE_SIZE } from "../-data/appointments-data"
import { SearchBox, Pages } from "../../-components/customer-controls"
import { Editor } from "../../-components/customer-dialogs"
import { Choice } from "../../../../-components/desk-choice"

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
        <SearchBox resource="appointments" value={searchValue} change={onSearchChange} />
        <Button className="primary" onClick={() => onCreateDialogOpenChange(true)}>
          <IconPlus size={15} />
          New appointment
        </Button>
      </div>
      <div className="records">
        <div className="record headings">
          <span>Appointment</span>
          <span>Date &amp; time</span>
          <span>Role</span>
        </div>
        {data?.items.map((a) => (
          <Link className="record" key={a.id} to="/appointments/$appointmentId" params={{ appointmentId: a.id }}>
            <strong>{a.name}</strong>
            <span>{dayjs(a.startsAt).format("D MMM YYYY · HH:mm")}</span>
            <span>{a.role}</span>
            <IconChevronRight size={15} />
          </Link>
        ))}
        {!data?.items.length && (
          <div className="empty">
            {searchValue.trim() ? "No appointments match your search." : "No appointments yet."}
          </div>
        )}
      </div>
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
  const valid = !!(
    visits &&
    master &&
    salon &&
    name.trim() &&
    date &&
    start.isValid() &&
    start.format("YYYY-MM-DDTHH:mm") === stamp &&
    !busy.has(time)
  )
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
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Input name="title" value={name} onValueChange={setName} required />
        </Field>
        <Choice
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
        <Choice
          label="Salon"
          placeholder="Select salon"
          value={salon}
          change={setSalon}
          options={salonsData?.items ?? []}
        />
        <Field>
          <FieldLabel>Date</FieldLabel>
          <Input type="date" name="date" required value={date} onValueChange={onDate} />
        </Field>
        <StartTimePicker busy={busy} value={time} onChange={setTime} />
        {busy.has(time) && <span role="alert">This master already has a booking at this time.</span>}
        <FormActions pending={createPending} disabled={!valid} label="Create appointment" onClose={close} />
      </form>
    </Editor>
  )
}
