import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"
import { useState } from "react"
import { z } from "zod"

import { type SelectOption, withPinnedOption } from "@/lib/resource-pagination"
import { useFields } from "@/lib/use-fields"
import { Entry } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-sheet"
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
  startsAt: string | null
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

  const form = useFields<FormValues>(
    {
      name: "",
      startsAt: defaultStartsAt ?? defaultStartsAtString(),
      clientId: defaultClientId ?? "",
      masterId: defaultMaster?.id ?? "",
      salonId: defaultSalon?.id ?? "",
    },
    z.object({
      name: z.string().trim().min(1, "Name is required"),
      startsAt: z.string().min(1, "Start time is required"),
      clientId: z.string().min(1, "Client is required"),
      masterId: z.string().min(1, "Master is required"),
      salonId: z.string().min(1, "Salon is required"),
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
      startsAt: dayjs(values.startsAt!).toISOString(),
      clientId: values.clientId,
      masterId: values.masterId,
      salonId: values.salonId,
    })

  return (
    <form onSubmit={form.submit(handleSubmit)}>
      <div className="opStack">
        <Entry label="Appointment name" placeholder="Appointment name" required={true} {...form.field("name")} />
        <Entry
          label="Date"
          type="date"
          required
          value={form.values.startsAt?.slice(0, 10)}
          onChange={(date) => form.set("startsAt", date + " " + (form.values.startsAt?.split(" ")[1] ?? "09:00"))}
        />
        <StartTimePicker
          value={form.values.startsAt?.split(" ")[1]?.slice(0, 5) ?? ""}
          busy={new Set()}
          onChange={(time) => form.set("startsAt", (form.values.startsAt?.split(" ")[0] ?? "") + " " + time)}
        />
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
        <div className="opEnd">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={loading} aria-busy={loading} className="primary">
            Create
          </Button>
        </div>
      </div>
    </form>
  )
}
