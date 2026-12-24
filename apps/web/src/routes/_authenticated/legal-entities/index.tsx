import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { trpc } from "@/utils/trpc"

import { LegalEntitiesIndex } from "./-components/index-page"
import { entityDirectory } from "./-data/directory"

export const Route = createFileRoute("/_authenticated/legal-entities/")({
  component: RouteComponent,
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(entityDirectory(context.queryClient)),
      context.queryClient.ensureQueryData(
        trpc.bankStatementAttachments.list.queryOptions({ assignmentStatus: "unassigned" }),
      ),
    ])
  },
})

function RouteComponent() {
  const legalEntitiesQuery = useQuery(entityDirectory(Route.useRouteContext().queryClient))
  const unassignedAttachments = useQuery(
    trpc.bankStatementAttachments.list.queryOptions({ assignmentStatus: "unassigned" }),
  ).data

  return (
    <LegalEntitiesIndex
      isAdmin={Route.useRouteContext().isAdmin}
      entities={legalEntitiesQuery.data ?? []}
      loading={legalEntitiesQuery.isPending}
      error={legalEntitiesQuery.error?.message}
      unassignedCount={unassignedAttachments?.totalCount ?? 0}
    />
  )
}
