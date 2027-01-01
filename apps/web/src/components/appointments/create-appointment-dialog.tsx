import dayjs from "dayjs"
import { useState } from "react"
import { z } from "zod"

import { type SelectOption, withPinnedOption } from "@/lib/resource-pagination"
import { useFields } from "@/lib/use-fields"
import { Entry } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-sheet"
import { FormActions } from "@/routes/-components/form-actions"
import { Pick } from "@/routes/-components/select-field"
import { StartTimePicker } from "@/routes/-components/start-time-picker"

type CreateAppointmentDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultMaster?: { id: string; name: string }
  defaultSalon?: { id: string; name: string }
  defaultClientId?: string
  defaultStartsAt?: string | null
  loading?: boolean
  error?: string
  optionsPending?: boolean
  onCreate: (values: CreateAppointmentSubmit) => void
  clientOptions: SelectOption[]
  masterOptions: SelectOption[]
  salonOptions: SelectOption[]
  clientSearch: string
  masterSearch: string
  onClientSearchChange: (value: string) => void
  onMasterSearchChange: (value: string) => void
}

type FormValues = {
  name: string
  date: string
  time: string
  clientId: string
  masterId: string
  salonId: string
}

type CreateAppointmentSubmit = {
  name: string
  startsAt: string
  clientId: string
  masterId: string
  salonId: string
}

const defaultStartsAtString = () => dayjs().startOf("hour").add(1, "hour").format("YYYY-MM-DD HH:mm:ss")

export function CreateAppointmentDialog({
  open,
  onOpenChange,
  defaultMaster,
  defaultSalon,
  defaultClientId,
  defaultStartsAt,
  loading,
  error,
  optionsPending,
  onCreate,
  clientOptions,
  masterOptions,
  salonOptions,
  clientSearch,
  masterSearch,
  onClientSearchChange,
  onMasterSearchChange,
}: CreateAppointmentDialogProps) {
  return (
    <Sheet title="New appointment" opened={open} onClose={() => onOpenChange(false)} pending={loading}>
      {error ? <p role="alert">{error}</p> : optionsPending ? <p role="status">Loading booking options…</p> : null}
      <CreateAppointmentForm
        defaultMaster={defaultMaster}
        defaultSalon={defaultSalon}
        defaultClientId={defaultClientId}
        defaultStartsAt={defaultStartsAt}
        loading={loading}
        onCreate={onCreate}
        clientOptions={clientOptions}
        masterOptions={masterOptions}
        salonOptions={salonOptions}
        clientSearch={clientSearch}
        masterSearch={masterSearch}
        onClientSearchChange={onClientSearchChange}
        onMasterSearchChange={onMasterSearchChange}
        onClose={() => onOpenChange(false)}
      />
    </Sheet>
  )
}

function CreateAppointmentForm({
  defaultMaster,
  defaultSalon,
  defaultClientId,
  defaultStartsAt,
  loading,
  onCreate,
  clientOptions: rawClientOptions,
  masterOptions: rawMasterOptions,
  salonOptions,
  clientSearch,
  masterSearch,
  onClientSearchChange,
  onMasterSearchChange,
  onClose,
}: Omit<CreateAppointmentDialogProps, "open" | "onOpenChange"> & { onClose: () => void }) {
  const [selectedCustomerOptions, setSelectedCustomerOptions] = useState<Record<string, SelectOption>>(
    defaultMaster ? { [defaultMaster.id]: { label: defaultMaster.name, value: defaultMaster.id } } : {},
  )

  const initial = defaultStartsAt ?? defaultStartsAtString()
  const form = useFields<FormValues>(
    {
      name: "",
      date: initial.slice(0, 10),
      time: initial.slice(11, 16),
      clientId: defaultClientId ?? "",
      masterId: defaultMaster?.id ?? "",
      salonId: defaultSalon?.id ?? "",
    },
    z
      .object({
        name: z.string().trim().min(1, "Name is required"),
        date: z.iso.date("Date is required"),
        time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Enter a 24-hour time, for example 10:15."),
        clientId: z.string().min(1, "Client is required"),
        masterId: z.string().min(1, "Master is required"),
        salonId: z.string().min(1, "Salon is required"),
      })
      .refine(({ date, time }) => dayjs(date + "T" + time).format("YYYY-MM-DDTHH:mm") === date + "T" + time, {
        path: ["time"],
        message: "Choose a valid local time.",
      }),
  )

  const clientOptions = withPinnedOption(rawClientOptions, selectedCustomerOptions[form.values.clientId])
  const masterOptions = withPinnedOption(rawMasterOptions, selectedCustomerOptions[form.values.masterId])

  const rememberCustomerOption = (value: string | null, options: SelectOption[]) => {
    if (!value) return
    const option = options.find((candidate) => candidate.value === value)
    if (!option) return
    setSelectedCustomerOptions((current) => ({ ...current, [option.value]: option }))
  }

  const handleSubmit = (values: FormValues) =>
    onCreate({
      name: values.name.trim(),
      startsAt: dayjs(values.date + "T" + values.time).toISOString(),
      clientId: values.clientId,
      masterId: values.masterId,
      salonId: values.salonId,
    })

  return (
    <form onSubmit={form.submit(handleSubmit)}>
      <div className="opStack">
        <Entry label="Appointment name" placeholder="Appointment name" required={true} {...form.field("name")} />
        <Entry label="Date" type="date" required {...form.field("date")} />
        <StartTimePicker busy={new Set()} {...form.field("time")} />
        {!defaultClientId && (
          <Pick
            label="Client"
            value={form.values.clientId}
            data={clientOptions}
            searchable={true}
            required={true}
            onChange={(value) => {
              form.set("clientId", value ?? "")
              rememberCustomerOption(value, clientOptions)
            }}
            searchValue={clientSearch}
            onSearchChange={onClientSearchChange}
            error={form.errors.clientId}
          />
        )}
        <Pick
          label="Master"
          value={form.values.masterId}
          data={masterOptions}
          searchable={true}
          required={true}
          onChange={(value) => {
            form.set("masterId", value ?? "")
            rememberCustomerOption(value, masterOptions)
          }}
          searchValue={masterSearch}
          onSearchChange={onMasterSearchChange}
          error={form.errors.masterId}
        />
        <Pick
          label="Salon"
          data={withPinnedOption(
            salonOptions,
            defaultSalon ? { value: defaultSalon.id, label: defaultSalon.name } : undefined,
          )}
          required={true}
          {...form.field("salonId")}
        />
        <FormActions pending={!!loading} onClose={onClose} label="Create appointment" />
      </div>
    </form>
  )
}
