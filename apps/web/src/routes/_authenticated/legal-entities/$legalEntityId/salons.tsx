import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { PageData } from "@/routes/-data/page-data"

import { salonDirectory } from "../-data/directory"
import { SalonsTab } from "./-components/salons-page"

export const Route = createFileRoute("/_authenticated/legal-entities/$legalEntityId/salons")({
  component: RouteComponent,
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(salonDirectory(context.queryClient))
  },
})

function RouteComponent() {
  const salonsDataQuery = useQuery(salonDirectory(Route.useRouteContext().queryClient))
  const salonsData = salonsDataQuery.data

  return (
    <PageData resource="salons" queries={[salonsDataQuery]}>
      {" "}
      <SalonsTab entityId={Route.useParams().legalEntityId} salons={salonsData ?? []} />
    </PageData>
  )
}
