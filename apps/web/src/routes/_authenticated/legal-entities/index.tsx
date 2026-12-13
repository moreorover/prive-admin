import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { trpc } from "@/utils/trpc"

import { hasRoutePermission } from "../-data/permissions"
import { LegalEntitiesIndex } from "./-components/index-page"

export const Route = createFileRoute("/_authenticated/legal-entities/")({
  component: RouteComponent,
  beforeLoad: ({ context }) => {
    if (!hasRoutePermission(context, "entities.read")) throw redirect({ to: "/customers" })
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(trpc.legalEntities.list.queryOptions({ pageSize: 100 })),
      context.queryClient.ensureQueryData(
        trpc.bankStatementAttachments.list.queryOptions({ assignmentStatus: "unassigned" }),
      ),
    ])
  },
})

function RouteComponent() {
  const legalEntitiesQuery = useQuery(trpc.legalEntities.list.queryOptions({ pageSize: 100 }))
  const unassignedAttachments = useQuery(
    trpc.bankStatementAttachments.list.queryOptions({ assignmentStatus: "unassigned" }),
  ).data

  return (
    <LegalEntitiesIndex
      legalEntitiesQuery={legalEntitiesQuery}
      unassignedCount={unassignedAttachments?.totalCount ?? 0}
    />
  )
}
