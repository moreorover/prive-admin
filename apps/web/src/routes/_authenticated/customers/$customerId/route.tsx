import { useQuery } from "@tanstack/react-query"
import { createFileRoute, retainSearchParams } from "@tanstack/react-router"
import { useState } from "react"

import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { useCreatePersonnelAction, useUpdateCustomerAction } from "./-actions/customer-detail-actions"
import { CustomerDetailPage } from "./-components/route-page"

export const Route = createFileRoute("/_authenticated/customers/$customerId")({
  component: RouteComponent,
  validateSearch: ({ fromAppointment }: Record<string, unknown>): { fromAppointment?: string } =>
    typeof fromAppointment === "string" && /^[a-zA-Z0-9_-]+$/.test(fromAppointment) ? { fromAppointment } : {},
  search: { middlewares: [retainSearchParams(["fromAppointment"])] },
  remountDeps: ({ params }) => params.customerId,
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(trpc.customers.get.queryOptions({ id: params.customerId })),
      context.queryClient.ensureQueryData(trpc.customers.summary.queryOptions({ id: params.customerId })),
    ])
  },
})

function RouteComponent() {
  const { customerId } = Route.useParams()
  const { fromAppointment } = Route.useSearch()
  const { isAdmin } = Route.useRouteContext()
  const createPersonnel = useCreatePersonnelAction()
  const navigate = Route.useNavigate()
  const customerQuery = useQuery(trpc.customers.get.queryOptions({ id: customerId }))
  const customer = customerQuery.data
  const summaryQuery = useQuery(trpc.customers.summary.queryOptions({ id: customerId }))
  const summary = summaryQuery.data
  const [editOpen, setEditOpen] = useState(false)
  const updateCustomer = useUpdateCustomerAction({ customerId, onUpdated: () => setEditOpen(false) })

  return (
    <PageData resource="customer details" queries={[customerQuery, summaryQuery]}>
      <CustomerDetailPage
        customerId={customerId}
        fromAppointment={fromAppointment}
        customer={customer}
        summary={summary}
        onCreatePersonnel={isAdmin ? (type) => createPersonnel.mutate({ customerId, type }) : undefined}
        createPersonnelPending={createPersonnel.isPending}
        editOpen={editOpen}
        updatePending={updateCustomer.isPending}
        error={updateCustomer.error?.message}
        onEditOpenChange={(value) => {
          updateCustomer.reset()
          setEditOpen(value)
        }}
        onUpdateCustomer={(values) => updateCustomer.mutate(values)}
        onTabChange={(activeTab, value) => {
          if (!value || value === activeTab) return
          if (value === "appointments") {
            navigate({ to: "/customers/$customerId/appointments", params: { customerId } })
            return
          }
          if (value === "notes") {
            navigate({ to: "/customers/$customerId/notes", params: { customerId } })
            return
          }
          if (value === "hair-sales") {
            navigate({ to: "/customers/$customerId/hair-sales", params: { customerId } })
          }
        }}
      />
    </PageData>
  )
}
