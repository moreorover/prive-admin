import { useDebouncedValue } from "@mantine/hooks"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"

import { trpc } from "@/utils/trpc"

import { hasRoutePermission } from "../-data/permissions"
import { useCreateHairOrderAction } from "./-actions/hair-order-actions"
import { HairOrdersPage } from "./-components/index-page"

const hairOrdersPageSize = 25
const defaultCustomersListInput = { page: 1, pageSize: 100, search: undefined as string | undefined }
const searchDebounceMs = 300

export const Route = createFileRoute("/_authenticated/hair-orders/")({
  component: RouteComponent,
  beforeLoad: ({ context }) => {
    if (!hasRoutePermission(context, "orders.read")) throw redirect({ to: "/customers" })
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(trpc.hairOrders.list.queryOptions({ page: 1, pageSize: hairOrdersPageSize })),
      context.queryClient.ensureQueryData(trpc.customers.list.queryOptions(defaultCustomersListInput)),
    ])
  },
})

function RouteComponent() {
  const [page, setPage] = useState(1)
  const [customerSearch, setCustomerSearch] = useState("")
  const [debouncedCustomerSearch] = useDebouncedValue(customerSearch, searchDebounceMs)
  const hairOrdersQuery = useQuery(trpc.hairOrders.list.queryOptions({ page, pageSize: hairOrdersPageSize }))
  const customersData = useQuery(
    trpc.customers.list.queryOptions({
      ...defaultCustomersListInput,
      search: debouncedCustomerSearch.trim() || undefined,
    }),
  ).data
  const createHairOrder = useCreateHairOrderAction({})

  return (
    <HairOrdersPage
      page={page}
      pageSize={hairOrdersPageSize}
      hairOrdersData={hairOrdersQuery.data}
      isLoading={hairOrdersQuery.isLoading}
      customerSearch={customerSearch}
      customersData={customersData}
      createPending={createHairOrder.isPending}
      onPageChange={setPage}
      onCustomerSearchChange={setCustomerSearch}
      onCreateHairOrder={(values) => createHairOrder.mutateAsync(values)}
    />
  )
}
