import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { useHairAssignmentActions } from "../-actions/hair-assignment-actions"
import { useHairOrderDetailActions } from "./-actions/hair-order-actions"
import { HairOrderDetailPage, type OrderPanel } from "./-components/hair-order-id-page"
import { hairOrderDetailQueryOptions, useHairOrderDetailData } from "./-data/hair-order-detail-data"
import { useOrderCustomers } from "./-data/order-list"

export const Route = createFileRoute("/_authenticated/hair-orders/$hairOrderId")({
  component: RouteComponent,
  remountDeps: ({ params }) => params.hairOrderId,
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(hairOrderDetailQueryOptions(params.hairOrderId))
  },
})

function RouteComponent() {
  const { hairOrderId } = Route.useParams()

  const navigate = Route.useNavigate()
  const [panel, setPanel] = useState<OrderPanel | null>(null)
  const creating = panel?.kind === "assign"
  const customers = useOrderCustomers(creating)
  const detailData = useHairOrderDetailData(hairOrderId, creating)
  const close = () => setPanel(null)
  const { recalculatePrices, updateHairOrder } = useHairOrderDetailActions({
    hairOrderId,
    invalidateKeys: detailData.assignedClientSummaryKeys,
    onUpdated: close,
  })
  const { createHairAssigned, updateHairAssigned, deleteHairAssigned } = useHairAssignmentActions({
    invalidateKeys: [{ queryKey: detailData.hairOrderQueryOptions.queryKey }, ...detailData.assignedClientSummaryKeys],
    selectedEditItem: panel?.kind === "editSale" ? panel.row : null,
    selectedDeleteItem: panel?.kind === "deleteSale" ? panel.row : null,
    onCreated: close,
    onUpdated: close,
    onDeleted: close,
  })
  const actions = {
    edit: updateHairOrder,
    assign: createHairAssigned,
    editSale: updateHairAssigned,
    deleteSale: deleteHairAssigned,
  }
  const active = panel ? actions[panel.kind] : null
  const { queryClient } = Route.useRouteContext()
  return (
    <PageData resource="hair order" queries={[detailData.orderQuery]}>
      <HairOrderDetailPage
        detailData={detailData}
        panel={panel}
        customers={customers}
        onPanel={(next) => {
          if (next) actions[next.kind].reset()
          customers.setSearch("")
          setPanel(next)
        }}
        pending={!!active?.isPending}
        error={active?.error?.message}
        recalculatePending={recalculatePrices.isPending}
        onRecalculate={() => recalculatePrices.mutate({ hairOrderId })}
        onUpdateOrder={(values) => updateHairOrder.mutate({ ...values, id: hairOrderId })}
        onCreate={(values) =>
          createHairAssigned.mutate(values, {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: trpc.customers.summary.queryKey({ id: values.clientId }) })
              if (values.hairOrderId !== hairOrderId)
                navigate({ to: "/hair-orders/$hairOrderId", params: { hairOrderId: values.hairOrderId } })
            },
          })
        }
        onUpdate={updateHairAssigned.mutate}
        onDelete={(id) => deleteHairAssigned.mutate({ id })}
      />
    </PageData>
  )
}
