import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import dayjs from "dayjs"
import { useState } from "react"
import { z } from "zod/mini"

import { useSaveBookingAction } from "../-actions/appointment-actions"
import { appointmentCustomerOptionsQueryOptions } from "../-data/calendar-data"
import { UiSdkPreviewPage } from "../../-components/ui-sdk-preview-page"
import { type Draft, weekOptions, mastersOptions, salonsOptions } from "../../-data/desk"

export const Route = createFileRoute("/_authenticated/appointments/")({
  component: RouteComponent,
  validateSearch: z.object({
    date: z.optional(z.iso.date()),
    text: z.optional(z.string()),
    staff: z.optional(z.string()),
    salon: z.optional(z.string()),
  }),
  loaderDeps: ({ search }) => ({ date: search.date ?? dayjs().format("YYYY-MM-DD") }),
  remountDeps: ({ search }) => search.date ?? dayjs().format("YYYY-MM-DD"),
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(weekOptions(deps.date, context.session.user.id))
  },
})

function RouteComponent() {
  const { session } = Route.useRouteContext()
  const { date } = Route.useLoaderDeps()
  const navigate = Route.useNavigate()
  const options = weekOptions(date, session.user.id)
  const week = useQuery(options)
  const [draft, setDraft] = useState<Draft>()
  const [search, setSearch] = useState("")
  const { text = "", staff = "", salon = "" } = Route.useSearch()
  const [filters, setDraftFilters] = useState({ text, staff, salon })
  function setFilters(next: typeof filters) {
    setDraftFilters(next)
    void navigate({
      replace: true,
      resetScroll: false,
      search: { date, text: next.text || undefined, staff: next.staff || undefined, salon: next.salon || undefined },
    })
  }
  const createOpen = !!draft && !draft.original
  const customers = useQuery({ ...appointmentCustomerOptionsQueryOptions(search), enabled: createOpen })
  const masters = useQuery({ ...mastersOptions, enabled: !!draft })
  const salons = useQuery({ ...salonsOptions, enabled: createOpen })
  const mutation = useSaveBookingAction(options, () => {
    setDraft(undefined)
    setSearch("")
    setFilters({ text: "", staff: "", salon: "" })
  })
  const optionError = masters.error || (!draft?.original && (customers.error || salons.error))
  return (
    <UiSdkPreviewPage
      date={date}
      visits={week.data ?? []}
      loading={week.isPending}
      {...scheduleFailure(week.isError, !!week.data, !!draft)}
      retrying={week.isFetching}
      retry={() => void week.refetch({ cancelRefetch: false })}
      setDate={(next) => {
        setDraft(undefined)
        setDraftFilters({ ...filters, staff: "", salon: "" })
        void navigate({ search: { date: next, text: filters.text || undefined } })
      }}
      filters={filters}
      setFilters={setFilters}
      editor={{
        draft: draft?.date === date ? draft : undefined,
        change: (next) => {
          if (mutation.isPending) return
          if (mutation.isError) mutation.reset()
          if (!next) setSearch("")
          setDraft(next)
        },
        customers: customers.data?.items ?? [],
        masters: masters.data ?? [],
        salons: salons.data ?? [],
        search,
        setSearch,
        searching: customers.isFetching,
        more: (customers.data?.totalCount ?? 0) > 100,
        error:
          mutation.error?.message ||
          (optionError ? "Unable to load booking options. Close and reopen to retry." : undefined),
        pending: mutation.isPending,
        submit: (values) => mutation.mutate(values),
      }}
    />
  )
}

function scheduleFailure(failed: boolean, cached: boolean, editing: boolean) {
  return { failed: failed && !cached && !editing, stale: failed && cached }
}
