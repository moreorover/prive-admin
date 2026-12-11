import { useDebouncedCallback } from "@mantine/hooks"
import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useState } from "react"

import { type HairAssignedRow } from "@/components/hair-assigned/hair-assigned-table"
import { PermissionNotice } from "@/components/permission-notice"
import { trpc } from "@/utils/trpc"

import { useHairAssignmentActions } from "../../-actions/hair-assignment-actions"
import { HairSalesPage } from "./-components/hair-sales-page"
import { searchSchema, useHairSalesData } from "./-data/hair-sales-data"

const searchNavigationDebounceMs = 300

export const Route = createFileRoute("/_authenticated/customers/$customerId/hair-sales")({
  component: RouteComponent,
  validateSearch: searchSchema,
})

function RouteComponent() {
  const { customerId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const [hairCreateOpen, setHairCreateOpen] = useState(false)
  const [hairEditItem, setHairEditItem] = useState<HairAssignedRow | null>(null)
  const [hairDeleteItem, setHairDeleteItem] = useState<HairAssignedRow | null>(null)
  const page = search.page ?? 1
  const searchValue = search.search ?? ""
  const permissions = Route.useRouteContext().permissions
  const canReadSales = permissions?.includes("sales.read") ?? false
  const [draftSearch, setDraftSearch] = useState(searchValue)
  const data = useHairSalesData({
    customerId,
    page,
    search: searchValue,
    availableHairOrdersEnabled: hairCreateOpen,
    canReadSales,
  })
  const customerSummaryQueryKey = trpc.customers.summary.queryOptions({ id: customerId }).queryKey
  const { createHairAssigned, updateHairAssigned, deleteHairAssigned } = useHairAssignmentActions({
    invalidateKeys: [{ queryKey: trpc.customers.hairAssigned.list.queryKey() }, { queryKey: customerSummaryQueryKey }],
    selectedEditItem: hairEditItem,
    selectedDeleteItem: hairDeleteItem,
  })
  const navigateToSearch = useDebouncedCallback((nextSearch: string) => {
    navigate({ search: { page: 1, search: nextSearch }, replace: true })
  }, searchNavigationDebounceMs)

  useEffect(() => {
    setDraftSearch(searchValue)
  }, [searchValue])

  if (!canReadSales || data.error) return <PermissionNotice resource="hair sales" />

  return (
    <HairSalesPage
      customerId={customerId}
      searchValue={draftSearch}
      data={data}
      hairCreateOpen={hairCreateOpen}
      hairEditItem={hairEditItem}
      hairDeleteItem={hairDeleteItem}
      createPending={createHairAssigned.isPending}
      updatePending={updateHairAssigned.isPending}
      deletePending={deleteHairAssigned.isPending}
      onHairCreateOpenChange={setHairCreateOpen}
      onHairEditItemChange={setHairEditItem}
      onHairDeleteItemChange={setHairDeleteItem}
      onSearchChange={(nextSearch) => {
        setDraftSearch(nextSearch)
        navigateToSearch(nextSearch)
      }}
      onPageChange={(nextPage) => {
        navigateToSearch.cancel()
        navigate({ search: { page: nextPage, search: searchValue } })
      }}
      onCreate={(values) => {
        navigateToSearch.cancel()
        createHairAssigned.mutate(values)
        navigate({ search: { page: 1, search: searchValue }, replace: true })
      }}
      onUpdate={(values) => updateHairAssigned.mutate(values)}
      onDelete={(id) => {
        navigateToSearch.cancel()
        deleteHairAssigned.mutate({ id })
        navigate({ search: { page: 1, search: searchValue }, replace: true })
      }}
    />
  )
}
