import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import dayjs from "dayjs"
import { useState } from "react"
import { useDebounce } from "use-debounce"
import { z } from "zod/mini"

import { trpc } from "@/utils/trpc"

import { useCreateAppointmentAction } from "./-actions/appointment-actions"
import { CalendarPage } from "./-components/calendar-page"
import {
  appointmentCustomerOptionsQueryOptions,
  appointmentSalonOptionsQueryOptions,
  calendarAppointmentsQueryOptions,
} from "./-data/calendar-data"
import { appointmentMasterOptionsQueryOptions } from "./appointments/-data/appointment-detail-data"

const searchDebounceMs = 300

export const Route = createFileRoute("/_authenticated/calendar")({
  component: RouteComponent,
  validateSearch: z.object({
    date: z.optional(z.iso.date()),
    view: z.optional(z.enum(["month", "week", "day"])),
  }),
  loaderDeps: ({ search }) => ({ date: search.date ?? dayjs().format("YYYY-MM-DD"), view: search.view ?? "day" }),
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(
      calendarAppointmentsQueryOptions(deps.date, deps.view, context.session.user.id),
    )
  },
})

function RouteComponent() {
  const navigate = Route.useNavigate()
  const { date, view } = Route.useLoaderDeps()
  const [createOpen, setCreateOpen] = useState(false)
  const [clientSearch, setClientSearch] = useState("")
  const [masterSearch, setMasterSearch] = useState("")
  const [debouncedClientSearch] = useDebounce(clientSearch, searchDebounceMs)
  const [debouncedMasterSearch] = useDebounce(masterSearch, searchDebounceMs)
  const appointmentsQueryOptions = calendarAppointmentsQueryOptions(date, view, Route.useRouteContext().session.user.id)
  const appointments = useQuery(appointmentsQueryOptions)
  const clientCustomersData = useQuery({
    ...appointmentCustomerOptionsQueryOptions(debouncedClientSearch),
    enabled: createOpen,
  })
  const masterCustomersData = useQuery({
    ...appointmentMasterOptionsQueryOptions(debouncedMasterSearch),
    enabled: createOpen,
  })
  const salonsData = useQuery({
    ...appointmentSalonOptionsQueryOptions(),
    enabled: createOpen,
  })
  const createAppointment = useCreateAppointmentAction({
    invalidateKeys: [{ queryKey: trpc.appointments.list.queryKey() }],
    onCreated: (created) => {
      setCreateOpen(false)
      if (created?.id) {
        navigate({ to: "/appointments/$appointmentId", params: { appointmentId: created.id } })
      }
    },
  })

  return (
    <CalendarPage
      view={view}
      date={date}
      createOpen={createOpen}
      clientSearch={clientSearch}
      masterSearch={masterSearch}
      appointmentsData={appointments.data}
      loading={appointments.isPending}
      error={appointments.error?.message}
      retrying={appointments.isFetching}
      onRetry={() => void appointments.refetch({ cancelRefetch: false })}
      clientCustomersData={clientCustomersData.data}
      masterCustomersData={masterCustomersData.data}
      salonsData={salonsData.data}
      createError={
        createAppointment.error?.message ??
        (clientCustomersData.isError || masterCustomersData.isError || salonsData.isError
          ? "Could not load booking options. Reopen to retry."
          : undefined)
      }
      optionsPending={clientCustomersData.isPending || masterCustomersData.isPending || salonsData.isPending}
      createPending={createAppointment.isPending}
      onViewChange={(view) => void navigate({ search: { date, view } })}
      onDateChange={(date, nextView = view) => void navigate({ search: { date, view: nextView } })}
      onCreateOpenChange={(open) => {
        setCreateOpen(open)
        if (!open) {
          createAppointment.reset()
          setClientSearch("")
          setMasterSearch("")
        }
      }}
      onClientSearchChange={setClientSearch}
      onMasterSearchChange={setMasterSearch}
      onCreateAppointment={(values) => createAppointment.mutate(values)}
      onOpenAppointment={(appointmentId) => navigate({ to: "/appointments/$appointmentId", params: { appointmentId } })}
    />
  )
}
