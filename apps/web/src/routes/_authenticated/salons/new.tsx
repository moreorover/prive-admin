import { createFileRoute } from "@tanstack/react-router"

import { useSalonActions } from "./-actions/salon-actions"
import { SalonCreate } from "./-components/salon-id-page"
import { salonSearch, salonReturn } from "./-data/salon-data"

export const Route = createFileRoute("/_authenticated/salons/new")({
  validateSearch: salonSearch,
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = Route.useNavigate()
  const back = salonReturn(Route.useSearch().entityId)
  const { create } = useSalonActions({ onSaved: () => navigate(back) })

  return (
    <SalonCreate
      error={create.error?.message}
      back={back}
      createPending={create.isPending}
      onCreate={(values) => create.mutate(values)}
    />
  )
}
