import { useDebouncedCallback } from "@mantine/hooks"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import { trpc } from "@/utils/trpc"

import type { UserRecord } from "./-components/user-dialogs"

import { useAdminActions } from "./-actions/admin-actions"
import { useRoleGroupActions } from "./-actions/role-group-actions"
import { AdminUsersPage } from "./-components/users-page"
import { adminUserSessionsQueryOptions, adminUsersQueryOptions, adminUsersSearchSchema } from "./-data/users-data"

const searchNavigationDebounceMs = 300

export const Route = createFileRoute("/_authenticated/admin/users")({
  component: RouteComponent,
  validateSearch: adminUsersSearchSchema,
  loaderDeps: ({ search }) => ({ page: search.page, search: search.search }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(adminUsersQueryOptions(deps.page, deps.search))
  },
})

function RouteComponent() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const page = search.page
  const searchValue = search.search
  const data = useQuery(adminUsersQueryOptions(page, searchValue)).data
  const actions = useAdminActions()
  const roleGroupActions = useRoleGroupActions()
  const [sessionsUser, setSessionsUser] = useState<UserRecord | null>(null)
  const sessions = useQuery(adminUserSessionsQueryOptions(sessionsUser?.id ?? null))
  const roleGroups = useQuery(trpc.roleGroups.list.queryOptions()).data ?? []
  const assignedRoleGroups =
    useQuery({
      ...trpc.roleGroups.user.queryOptions({ userId: sessionsUser?.id ?? "" }),
      enabled: Boolean(sessionsUser),
    }).data ?? []
  const navigateToSearch = useDebouncedCallback((nextSearch: string) => {
    navigate({ search: { page: 1, search: nextSearch }, replace: true })
  }, searchNavigationDebounceMs)

  return (
    <AdminUsersPage
      key={searchValue}
      page={page}
      searchValue={searchValue}
      data={data}
      actions={actions}
      sessionsUser={sessionsUser}
      sessions={sessions.data?.sessions ?? []}
      sessionsPending={sessions.isPending}
      roleGroups={roleGroups}
      assignedRoleGroups={assignedRoleGroups}
      onRoleGroupsChange={async (userId, nextIds) => {
        const currentIds = new Set(assignedRoleGroups.map((group) => group.id))
        const next = new Set(nextIds)
        await Promise.all([
          ...nextIds
            .filter((id) => !currentIds.has(id))
            .map((roleGroupId) => roleGroupActions.assign.mutateAsync({ userId, roleGroupId })),
          ...assignedRoleGroups
            .filter((group) => !next.has(group.id))
            .map((group) => roleGroupActions.unassign.mutateAsync({ userId, roleGroupId: group.id })),
        ])
      }}
      onOpenSessions={setSessionsUser}
      onCloseSessions={() => setSessionsUser(null)}
      onSearchChange={(nextSearch) => {
        navigateToSearch(nextSearch)
      }}
      onPageChange={(nextPage) => {
        navigateToSearch.cancel()
        navigate({ search: { page: nextPage, search: searchValue } })
      }}
    />
  )
}
