import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { PageData } from "@/routes/-data/page-data"

import { useSalonActions } from "./-actions/salon-actions"
import { SalonEdit } from "./-components/salon-id-page"
import { salonQueryOptions, salonSearch, salonReturn } from "./-data/salon-data"

export const Route = createFileRoute("/_authenticated/salons/$salonId")({
  validateSearch: salonSearch,
  component: RouteComponent,
  loader: async ({ context, params }) => context.queryClient.ensureQueryData(salonQueryOptions(params.salonId)),
})

function RouteComponent() {
  const { salonId } = Route.useParams()
  const navigate = Route.useNavigate()
  const back = salonReturn(Route.useSearch().entityId)
  const salonQuery = useQuery(salonQueryOptions(salonId))
  const salon = salonQuery.data
  const { update } = useSalonActions({ onSaved: () => navigate(back) })

  return (
    <PageData resource="salon" queries={[salonQuery]}>
      <SalonEdit
        error={update.error?.message}
        back={back}
        salonId={salonId}
        salon={salon}
        updatePending={update.isPending}
        onUpdate={(values) => update.mutate({ ...values, id: salonId })}
      />
    </PageData>
  )
}
