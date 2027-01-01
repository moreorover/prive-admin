import { createFileRoute, redirect } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { useDebouncedCallback } from "use-debounce"

import { type HairAssignedRow } from "@/components/hair-assigned/row"
import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { useHairAssignmentActions } from "../../-actions/hair-assignment-actions"
import { HairSalesPage } from "./-components/hair-sales-page"
import { HAIR_SALES_PAGE_SIZE, hairSalesQueryOptions, searchSchema, useHairSalesData } from "./-data/hair-sales-data"

const searchNavigationDebounceMs = 300

export const Route = createFileRoute("/_authenticated/customers/$customerId/hair-sales")({
  component: RouteComponent,
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({
    page: search.page ?? 1,
    search: search.search ?? "",
  }),
  loader: async ({ context, deps, params }) => {
    const data = await context.queryClient.ensureQueryData(
      hairSalesQueryOptions(params.customerId, deps.page, deps.search),
    )
    const totalPages = Math.max(1, Math.ceil(data.totalCount / HAIR_SALES_PAGE_SIZE))
    if (deps.page > totalPages) {
      throw redirect({
        to: "/customers/$customerId/hair-sales",
        params: { customerId: params.customerId },
        search: { page: totalPages, search: deps.search },
      })
    }
  },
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
  const [draftSearch, setDraftSearch] = useState(searchValue)
  const data = useHairSalesData({ customerId, page, search: searchValue, availableHairOrdersEnabled: hairCreateOpen })
  const customerSummaryQueryKey = trpc.customers.summary.queryOptions({ id: customerId }).queryKey
  const { createHairAssigned, updateHairAssigned, deleteHairAssigned } = useHairAssignmentActions({
    invalidateKeys: [{ queryKey: customerSummaryQueryKey }],
    onCreated: () => {
      setHairCreateOpen(false)
      navigateToSearch.cancel()
      navigate({ search: { page: 1, search: searchValue }, replace: true })
    },
    onUpdated: () => setHairEditItem(null),
    onDeleted: () => {
      setHairDeleteItem(null)
      if (page > 1 && data.hairAssigned.length === 1)
        navigate({ search: { page: page - 1, search: searchValue }, replace: true })
    },
    selectedEditItem: hairEditItem,
    selectedDeleteItem: hairDeleteItem,
  })
  const navigateToSearch = useDebouncedCallback((nextSearch: string) => {
    navigate({ search: { page: 1, search: nextSearch }, replace: true })
  }, searchNavigationDebounceMs)

  useEffect(() => {
    setDraftSearch(searchValue)
  }, [searchValue])

  return (
    <PageData resource="hair sales" queries={[data.entries]}>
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
        error={
          (hairCreateOpen ? createHairAssigned : hairEditItem ? updateHairAssigned : deleteHairAssigned).error?.message
        }
        onHairCreateOpenChange={(v) => {
          createHairAssigned.reset()
          setHairCreateOpen(v)
        }}
        onHairEditItemChange={(v) => {
          updateHairAssigned.reset()
          setHairEditItem(v)
        }}
        onHairDeleteItemChange={(v) => {
          deleteHairAssigned.reset()
          setHairDeleteItem(v)
        }}
        onSearchChange={(nextSearch) => {
          setDraftSearch(nextSearch)
          navigateToSearch(nextSearch)
        }}
        onPageChange={(nextPage) => {
          navigateToSearch.cancel()
          navigate({ search: { page: nextPage, search: searchValue } })
        }}
        onCreate={createHairAssigned.mutate}
        onUpdate={updateHairAssigned.mutate}
        onDelete={(id) => deleteHairAssigned.mutate({ id })}
      />
    </PageData>
  )
}
