import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"

import { PageData } from "@/routes/-data/page-data"

import { useCreateHairOrderAction } from "./-actions/hair-order-actions"
import { HairOrdersPage } from "./-components/index-page"
import { orderListOptions, orderSearch, pageSize, useOrderCustomers } from "./-data/order-list"

export const Route = createFileRoute("/_authenticated/hair-orders/")({
  component: RouteComponent,
  validateSearch: orderSearch,
  loaderDeps: ({ search }) => ({ page: search.page ?? 1, status: search.status, available: search.available }),
  loader: async ({ context, deps }) => {
    const data = await context.queryClient.ensureQueryData(orderListOptions(deps))
    const last = Math.max(1, Math.ceil(data.totalCount / pageSize))
    if (deps.page > last) throw redirect({ to: "/hair-orders", search: { ...deps, page: last } })
  },
})
function RouteComponent() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const [open, setOpen] = useState(false)
  const customers = useOrderCustomers(open)
  const orders = useQuery(orderListOptions(search))
  const create = useCreateHairOrderAction({
    onCreated: (id) => {
      setOpen(false)
      navigate({ to: "/hair-orders/$hairOrderId", params: { hairOrderId: id } })
    },
  })
  return (
    <PageData resource="hair orders" queries={[orders]}>
      <HairOrdersPage
        search={search}
        onSearch={(next) => navigate({ search: next })}
        data={orders.data}
        open={open}
        onOpen={(value) => {
          customers.setSearch("")
          create.reset()
          setOpen(value)
        }}
        customers={customers}
        pending={create.isPending}
        error={create.error?.message}
        onCreate={create.mutate}
      />
    </PageData>
  )
}
