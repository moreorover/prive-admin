import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { useDebouncedCallback } from "use-debounce"

import { useSearchDraft } from "@/lib/use-search-draft"
import { PageData } from "@/routes/-data/page-data"

import type { UserRecord } from "./-components/user-dialogs"

import { useAdminActions } from "./-actions/admin-actions"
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
  const dataQuery = useQuery(adminUsersQueryOptions(page, searchValue))
  const data = dataQuery.data
  const actions = useAdminActions()
  const [sessionsUser, setSessionsUser] = useState<UserRecord | null>(null)
  const sessions = useQuery(adminUserSessionsQueryOptions(sessionsUser?.id ?? null))
  const navigateToSearch = useDebouncedCallback((nextSearch: string) => {
    navigate({ search: { page: 1, search: nextSearch }, replace: true })
  }, searchNavigationDebounceMs)

  const [draft, setDraft] = useSearchDraft(searchValue, navigateToSearch)
  return (
    <PageData resource="users" queries={[dataQuery]}>
      <AdminUsersPage
        page={page}
        searchValue={draft}
        data={data}
        actions={{
          createUser: { pending: actions.createUser.isPending, run: actions.createUser.mutateAsync },
          updateUser: { pending: actions.updateUser.isPending, run: actions.updateUser.mutateAsync },
          setRole: { pending: actions.setRole.isPending, run: actions.setRole.mutateAsync },
          setPassword: { pending: actions.setPassword.isPending, run: actions.setPassword.mutateAsync },
          banUser: { pending: actions.banUser.isPending, run: actions.banUser.mutateAsync },
          unbanUser: { pending: actions.unbanUser.isPending, run: actions.unbanUser.mutateAsync },
          revokeSessions: { pending: actions.revokeSessions.isPending, run: actions.revokeSessions.mutateAsync },
          revokeSession: { pending: actions.revokeSession.isPending, run: actions.revokeSession.mutateAsync },
          impersonateUser: { pending: actions.impersonateUser.isPending, run: actions.impersonateUser.mutateAsync },
          removeUser: { pending: actions.removeUser.isPending, run: actions.removeUser.mutateAsync },
        }}
        sessionsUser={sessionsUser}
        sessions={sessions.data?.sessions ?? []}
        sessionsPending={sessions.isPending}
        sessionsError={sessions.isError}
        onOpenSessions={setSessionsUser}
        onCloseSessions={() => setSessionsUser(null)}
        onSearchChange={(nextSearch) => {
          setDraft(nextSearch)
          navigateToSearch(nextSearch)
        }}
        onPageChange={(nextPage) => {
          navigateToSearch.cancel()
          navigate({ search: { page: draft === searchValue ? nextPage : 1, search: draft } })
        }}
      />
    </PageData>
  )
}
