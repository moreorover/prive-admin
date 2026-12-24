import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { salonDirectory } from "../-data/directory"
import { SalonsTab } from "./-components/salons-page"

export const Route = createFileRoute("/_authenticated/legal-entities/$legalEntityId/salons")({
  component: RouteComponent,
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(salonDirectory(context.queryClient))
  },
})

function RouteComponent() {
  const salonsData = useQuery(salonDirectory(Route.useRouteContext().queryClient)).data

  return <SalonsTab entityId={Route.useParams().legalEntityId} salons={salonsData ?? []} />
}
