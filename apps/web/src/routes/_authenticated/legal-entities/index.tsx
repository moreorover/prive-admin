import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod/mini"

import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { LegalEntitiesIndex } from "./-components/index-page"
import { entityDirectory } from "./-data/directory"

export const Route = createFileRoute("/_authenticated/legal-entities/")({
  component: RouteComponent,
  validateSearch: z.object({ search: z.optional(z.string()) }),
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
  const navigate = Route.useNavigate()
  const { search } = Route.useSearch()
  const legalEntitiesQuery = useQuery(entityDirectory(Route.useRouteContext().queryClient))
  const unassignedAttachments = useQuery(
    trpc.bankStatementAttachments.list.queryOptions({ assignmentStatus: "unassigned" }),
  ).data

  return (
    <PageData resource="legal entities" queries={[legalEntitiesQuery]}>
      <LegalEntitiesIndex
        initialSearch={search}
        onSearch={(value) =>
          void navigate({ search: { search: value || undefined }, replace: true, resetScroll: false })
        }
        isAdmin={Route.useRouteContext().isAdmin}
        entities={legalEntitiesQuery.data ?? []}
        loading={legalEntitiesQuery.isPending}
        unassignedCount={unassignedAttachments?.totalCount ?? 0}
      />
    </PageData>
  )
}
