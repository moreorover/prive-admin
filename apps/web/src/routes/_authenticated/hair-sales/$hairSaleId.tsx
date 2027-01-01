import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { HairSaleDetailPage } from "./-components/hair-sale-id-page"
import { searchSchema } from "./-data/index-data"

export const Route = createFileRoute("/_authenticated/hair-sales/$hairSaleId")({
  component: RouteComponent,
  validateSearch: searchSchema,
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(trpc.hairAssigned.get.queryOptions({ id: params.hairSaleId }))
  },
})

function RouteComponent() {
  const { hairSaleId } = Route.useParams()
  const saleQuery = useQuery(trpc.hairAssigned.get.queryOptions({ id: hairSaleId }))
  const sale = saleQuery.data

  return (
    <PageData resource="hair sale" queries={[saleQuery]}>
      {" "}
      <HairSaleDetailPage sale={sale} filters={Route.useSearch()} />
    </PageData>
  )
}
