import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { trpc } from "@/utils/trpc"

import { hasRoutePermission } from "../../../-data/permissions"
import { BankAccountsTab } from "./-components/index-page"

export const Route = createFileRoute("/_authenticated/legal-entities/$legalEntityId/bank-accounts/")({
  component: RouteComponent,
  beforeLoad: ({ context }) => {
    if (!hasRoutePermission(context, "banking.read")) throw redirect({ to: "/customers" })
  },
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(trpc.legalEntities.get.queryOptions({ id: params.legalEntityId }))
  },
})

function RouteComponent() {
  const { legalEntityId } = Route.useParams()
  const legalEntity = useQuery(trpc.legalEntities.get.queryOptions({ id: legalEntityId })).data

  return <BankAccountsTab legalEntityId={legalEntityId} legalEntity={legalEntity} />
}
