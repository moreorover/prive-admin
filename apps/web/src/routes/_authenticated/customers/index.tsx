import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { useDebouncedCallback } from "use-debounce"

import { PageData } from "@/routes/-data/page-data"

import { useCreateCustomerAction } from "./-actions/customer-actions"
import { CustomersPage } from "./-components/index-page"
import { PAGE_SIZE, customersListQueryOptions, searchSchema } from "./-data/index-data"

const searchNavigationDebounceMs = 300

export const Route = createFileRoute("/_authenticated/customers/")({
  component: RouteComponent,
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({
    page: search.page ?? 1,
    search: search.search ?? "",
  }),
  loader: async ({ context, deps }) => {
    const result = await context.queryClient.ensureQueryData(customersListQueryOptions(deps.page, deps.search))
    const last = Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE))
    if (deps.page > last) throw redirect({ to: "/customers", search: { ...deps, page: last } })
  },
})

function RouteComponent() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const page = search.page ?? 1
  const searchValue = search.search ?? ""
  const [draftSearch, setDraftSearch] = useState(searchValue)
  const dataQuery = useQuery(customersListQueryOptions(page, searchValue))
  const data = dataQuery.data
  const [open, setOpen] = useState(false)
  const createCustomer = useCreateCustomerAction({ onCreated: () => setOpen(false) })
  const navigateToSearch = useDebouncedCallback((nextSearch: string) => {
    navigate({ search: { page: 1, search: nextSearch }, replace: true })
  }, searchNavigationDebounceMs)

  useEffect(() => {
    setDraftSearch(searchValue)
  }, [searchValue])

  return (
    <PageData resource="customers" queries={[dataQuery]}>
      <CustomersPage
        page={page}
        searchValue={draftSearch}
        data={data}
        createCustomerPending={createCustomer.isPending}
        open={open}
        onOpen={(value) => {
          createCustomer.reset()
          setOpen(value)
        }}
        error={createCustomer.error?.message}
        onCreateCustomer={createCustomer.mutate}
        onSearchChange={(nextSearch) => {
          setDraftSearch(nextSearch)
          navigateToSearch(nextSearch)
        }}
        onPageChange={(nextPage) => {
          navigateToSearch.cancel()
          navigate({ search: { page: nextPage, search: searchValue } })
        }}
      />
    </PageData>
  )
}
