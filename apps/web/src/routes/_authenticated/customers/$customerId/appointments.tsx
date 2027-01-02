import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import dayjs from "dayjs"
import { useEffect, useState } from "react"
import { useDebouncedCallback, useDebounce } from "use-debounce"

import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { useCreateAppointmentAction } from "../../-actions/appointment-actions"
import { weekOptions } from "../../../-data/desk"
import { CustomerAppointmentsPage } from "./-components/appointments-page"
import {
  PAGE_SIZE,
  appointmentMasterOptionsQueryOptions,
  appointmentSalonOptionsQueryOptions,
  appointmentsQueryOptions,
  getCustomerAppointmentRole,
  searchSchema,
} from "./-data/appointments-data"

const searchNavigationDebounceMs = 300
const searchDebounceMs = 300

export const Route = createFileRoute("/_authenticated/customers/$customerId/appointments")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({
    page: search.page ?? 1,
    search: search.search ?? "",
  }),
  loader: async ({ context, deps, params }) => {
    const data = await context.queryClient.ensureQueryData(
      appointmentsQueryOptions(params.customerId, deps.page, deps.search),
    )
    const totalPages = Math.max(1, Math.ceil(data.totalCount / PAGE_SIZE))
    if (deps.page > totalPages) {
      throw redirect({
        to: "/customers/$customerId/appointments",
        params: { customerId: params.customerId },
        search: { page: totalPages, search: deps.search },
      })
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { customerId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const page = search.page ?? 1
  const searchValue = search.search ?? ""
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [draftSearch, setDraftSearch] = useState(searchValue)
  const [masterSearch, setMasterSearch] = useState("")
  const [debouncedMasterSearch] = useDebounce(masterSearch, searchDebounceMs)
  const dataQuery = useQuery(appointmentsQueryOptions(customerId, page, searchValue))
  const data = dataQuery.data
  const roleAwareData = data
    ? {
        ...data,
        items: data.items.flatMap((appointment) => {
          const role = getCustomerAppointmentRole(appointment, customerId)
          return role ? [{ ...appointment, role }] : []
        }),
      }
    : undefined
  const { session } = Route.useRouteContext()
  const [day, setDay] = useState("")
  const availability = useQuery({
    ...weekOptions(day || dayjs().format("YYYY-MM-DD"), session.user.id),
    enabled: createDialogOpen,
  })
  const masterCustomersData = useQuery({
    ...appointmentMasterOptionsQueryOptions(debouncedMasterSearch),
    enabled: createDialogOpen,
  })
  const salonsData = useQuery({
    ...appointmentSalonOptionsQueryOptions(),
    enabled: createDialogOpen,
  })
  const createAppointment = useCreateAppointmentAction({
    invalidateKeys: [
      { queryKey: trpc.appointments.list.queryKey() },
      { queryKey: trpc.customers.appointments.list.queryKey() },
      { queryKey: trpc.customers.summary.queryKey() },
    ],
    onCreated: (created) => {
      setCreateDialogOpen(false)
      if (created?.id) {
        navigate({ to: "/appointments/$appointmentId", params: { appointmentId: created.id } })
      }
    },
  })
  const navigateToSearch = useDebouncedCallback((nextSearch: string) => {
    navigate({ search: { page: 1, search: nextSearch }, replace: true })
  }, searchNavigationDebounceMs)

  useEffect(() => {
    setDraftSearch(searchValue)
  }, [searchValue])

  return (
    <PageData resource="appointments" queries={[dataQuery]}>
      <CustomerAppointmentsPage
        customerId={customerId}
        page={page}
        searchValue={draftSearch}
        data={roleAwareData}
        createDialogOpen={createDialogOpen}
        masterSearch={masterSearch}
        masterCustomersData={masterCustomersData.data}
        salonsData={salonsData.data}
        visits={availability.data}
        date={day}
        onDate={setDay}
        error={
          createAppointment.error?.message ??
          (availability.isError || masterCustomersData.isError || salonsData.isError
            ? "Could not load booking options. Reopen to retry."
            : undefined)
        }
        createPending={createAppointment.isPending}
        onCreateAppointment={(values) => createAppointment.mutate(values)}
        onCreateDialogOpenChange={(open) => {
          setMasterSearch("")
          createAppointment.reset()
          setDay(dayjs().add(1, "hour").format("YYYY-MM-DD"))
          setCreateDialogOpen(open)
        }}
        onMasterSearchChange={setMasterSearch}
        onSearchChange={(nextSearch) => {
          setDraftSearch(nextSearch)
          navigateToSearch(nextSearch)
        }}
        onPageChange={(nextPage) => {
          navigateToSearch.cancel()
          navigate({ search: { page: nextPage, search: searchValue } })
        }}
      />
    </PageData>
  )
}
