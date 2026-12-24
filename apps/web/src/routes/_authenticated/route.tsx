import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect, useNavigate, useMatch } from "@tanstack/react-router"

import { authClient } from "@/lib/auth-client"
import { readRouteSession } from "@/lib/route-session"
import { trpc } from "@/utils/trpc"

import { useStopImpersonatingAction } from "./-actions/impersonation-actions"
import { AuthenticatedErrorComponent, AuthenticatedLayout } from "./-components/route-page"

export const Route = createFileRoute("/_authenticated")({
  component: RouteComponent,
  errorComponent: AuthenticatedErrorComponent,
  beforeLoad: async ({ location }) => {
    const session = await readRouteSession()
    if (session.error) {
      throw new Error(session.error.message || "Failed to load session")
    }
    if (!session.data) {
      throw redirect({
        to: "/login",
        search: { redirect: location.href },
      })
    }
    return {
      session: session.data,
      isAdmin: session.data.user.role?.split(",").includes("admin") ?? false,
    }
  },
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(
      trpc.bankStatementAttachments.list.queryOptions({ assignmentStatus: "unassigned" }),
    )
  },
})

function RouteComponent() {
  const entities = useMatch({ from: "/_authenticated/legal-entities/", shouldThrow: false })
  const entity = useMatch({ from: "/_authenticated/legal-entities/$legalEntityId", shouldThrow: false })
  const transactions = useMatch({ from: "/_authenticated/bank-transactions", shouldThrow: false })
  const sales = useMatch({ from: "/_authenticated/hair-sales", shouldThrow: false })
  const orders = useMatch({ from: "/_authenticated/hair-orders", shouldThrow: false })
  const customers = useMatch({ from: "/_authenticated/customers", shouldThrow: false })
  const { isAdmin } = Route.useRouteContext()
  const navigate = useNavigate()
  const currentSession = authClient.useSession()
  const stopImpersonating = useStopImpersonatingAction({
    onStopped: () => void navigate({ to: "/admin/users", search: { page: 1, search: "" } }),
  })
  const unassignedAttachments = useQuery(
    trpc.bankStatementAttachments.list.queryOptions({ assignmentStatus: "unassigned" }),
  ).data

  return (
    <AuthenticatedLayout
      isAdmin={isAdmin}
      onSignOut={() =>
        void authClient.signOut({
          fetchOptions: {
            onSuccess: () => {
              void navigate({ to: "/" })
            },
          },
        })
      }
      showDesk={
        !!useMatch({ from: "/_authenticated/appointments/$appointmentId", shouldThrow: false }) ||
        !!customers ||
        !!orders ||
        !!transactions ||
        !!entities ||
        !!entity ||
        !!sales
      }
      badges={{ unassigned: unassignedAttachments?.totalCount ?? 0 }}
      isImpersonating={Boolean(currentSession.data?.session?.impersonatedBy)}
      onStopImpersonating={() => stopImpersonating.mutate()}
    />
  )
}
