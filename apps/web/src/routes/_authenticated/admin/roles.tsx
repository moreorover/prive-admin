import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { useRoleGroupActions } from "./-actions/role-group-actions"
import { RoleGroupsPage } from "./-components/role-groups-page"
import { roleGroupPermissionsQueryOptions, roleGroupsQueryOptions } from "./-data/role-groups-data"

export const Route = createFileRoute("/_authenticated/admin/roles")({
  component: RouteComponent,
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(roleGroupsQueryOptions()),
      context.queryClient.ensureQueryData(roleGroupPermissionsQueryOptions()),
    ])
  },
})

function RouteComponent() {
  const groups = useQuery(roleGroupsQueryOptions()).data ?? []
  const permissions = useQuery(roleGroupPermissionsQueryOptions()).data ?? []
  const actions = useRoleGroupActions()
  return (
    <RoleGroupsPage
      groups={groups}
      permissions={permissions}
      pending={actions.create.isPending || actions.update.isPending}
      onCreate={(input) => actions.create.mutateAsync(input)}
      onUpdate={(input) => actions.update.mutateAsync(input)}
    />
  )
}
