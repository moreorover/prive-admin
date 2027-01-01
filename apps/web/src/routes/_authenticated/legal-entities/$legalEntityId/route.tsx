import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useLocation } from "@tanstack/react-router"
import { useState } from "react"

import { getLegalEntitySectionFromPath } from "@/lib/legal-entity-navigation"
import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { entityDirectory } from "../-data/directory"
import { useUpdateLegalEntityAction } from "./-actions/legal-entity-actions"
import { LegalEntityLayout } from "./-components/route-page"

export const Route = createFileRoute("/_authenticated/legal-entities/$legalEntityId")({
  component: RouteComponent,
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(trpc.legalEntities.get.queryOptions({ id: params.legalEntityId })),
      context.queryClient.ensureQueryData(entityDirectory(context.queryClient)),
    ])
  },
})

function RouteComponent() {
  const { legalEntityId } = Route.useParams()
  const legalEntityQuery = useQuery(trpc.legalEntities.get.queryOptions({ id: legalEntityId }))
  const legalEntitiesDataQuery = useQuery(entityDirectory(Route.useRouteContext().queryClient))
  const legalEntitiesData = legalEntitiesDataQuery.data
  const [editing, setEditing] = useState<string | null>(null)
  const navigate = Route.useNavigate()
  const section = useLocation({ select: (l) => getLegalEntitySectionFromPath(l.pathname) })
  const save = useUpdateLegalEntityAction({ legalEntityId, onUpdated: () => setEditing(null) })

  return (
    <PageData resource="legal entity" queries={[legalEntitiesDataQuery, legalEntityQuery]}>
      <LegalEntityLayout
        isAdmin={Route.useRouteContext().isAdmin}
        entity={legalEntityQuery.data}
        section={section}
        onSwitch={(id) =>
          navigate({ to: `/legal-entities/$legalEntityId/${section}`, params: { legalEntityId: id }, search: true })
        }
        editing={editing === legalEntityId}
        onEdit={(open) => {
          save.reset()
          setEditing(open ? legalEntityId : null)
        }}
        saveError={save.error?.message}
        legalEntities={legalEntitiesData ?? []}
        savePending={save.isPending}
        onSaveLegalEntity={(values) => save.mutate(values)}
      />
    </PageData>
  )
}
