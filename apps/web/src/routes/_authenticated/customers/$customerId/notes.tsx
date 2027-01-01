import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { useDebouncedCallback } from "use-debounce"

import { PageData } from "@/routes/-data/page-data"

import { useCustomerNoteActions } from "./-actions/note-actions"
import { NotesPage } from "./-components/notes-page"
import { PAGE_SIZE, notesQueryOptions, searchSchema } from "./-data/notes-data"

const searchNavigationDebounceMs = 300

export const Route = createFileRoute("/_authenticated/customers/$customerId/notes")({
  component: RouteComponent,
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({
    page: search.page ?? 1,
    search: search.search ?? "",
  }),
  loader: async ({ context, deps, params }) => {
    const data = await context.queryClient.ensureQueryData(notesQueryOptions(params.customerId, deps.page, deps.search))
    const totalPages = Math.max(1, Math.ceil(data.totalCount / PAGE_SIZE))
    if (deps.page > totalPages) {
      throw redirect({
        to: "/customers/$customerId/notes",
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
  const page = search.page ?? 1
  const searchValue = search.search ?? ""
  const [draftSearch, setDraftSearch] = useState(searchValue)
  const dataQuery = useQuery(notesQueryOptions(customerId, page, searchValue))
  const data = dataQuery.data
  const navigateToSearch = useDebouncedCallback((nextSearch: string) => {
    navigate({ search: { page: 1, search: nextSearch }, replace: true })
  }, searchNavigationDebounceMs)
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const { createNote, deleteNote } = useCustomerNoteActions({
    customerId,
    onCreated: () => {
      setOpen(false)
      navigateToSearch.cancel()
      navigate({ search: { page: 1, search: searchValue }, replace: true })
    },
  })

  useEffect(() => {
    setDraftSearch(searchValue)
  }, [searchValue])

  return (
    <PageData resource="notes" queries={[dataQuery]}>
      <NotesPage
        customerId={customerId}
        page={page}
        searchValue={draftSearch}
        data={data}
        createPending={createNote.isPending}
        open={open}
        onOpen={(value) => {
          createNote.reset()
          setOpen(value)
        }}
        deleting={deleting}
        onDeleting={(id) => {
          deleteNote.reset()
          setDeleting(id)
        }}
        error={(open ? createNote : deleteNote).error?.message}
        deletePending={deleteNote.isPending}
        onCreateNote={createNote.mutate}
        onDeleteNote={(id) =>
          deleteNote.mutate(
            { id },
            {
              onSuccess: () => {
                setDeleting(null)
                if (page > 1 && data?.items.length === 1)
                  navigate({ search: { page: page - 1, search: searchValue }, replace: true })
              },
            },
          )
        }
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
