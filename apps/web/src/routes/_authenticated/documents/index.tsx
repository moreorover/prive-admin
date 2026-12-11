import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { useBankAttachmentExport } from "../-actions/bank-attachment-export-actions"
import { bankTransactionsOptionsQueryOptions } from "../-data/bank-transactions-data"
import { hasRoutePermission } from "../-data/permissions"
import { useDocumentActions } from "./-actions/document-actions"
import { DocumentsPage } from "./-components/index-page"
import { documentsQueryOptions, PAGE_SIZE, searchSchema } from "./-data/index-data"

export const Route = createFileRoute("/_authenticated/documents/")({
  component: RouteComponent,
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (!hasRoutePermission(context, "documents.read")) throw redirect({ to: "/customers" })
  },
  loaderDeps: ({ search }) => ({
    page: search.page ?? 1,
    status: search.status ?? "unassigned",
  }),
  loader: async ({ context, deps }) => {
    const [data] = await Promise.all([
      context.queryClient.ensureQueryData(documentsQueryOptions(deps)),
      context.queryClient.ensureQueryData(bankTransactionsOptionsQueryOptions(context.queryClient)),
    ])
    const totalPages = Math.max(1, Math.ceil(data.totalCount / PAGE_SIZE))
    if (deps.page > totalPages) {
      throw redirect({
        to: "/documents",
        search: { page: totalPages, status: deps.status },
      })
    }
  },
})

function RouteComponent() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const status = search.status ?? "unassigned"
  const page = search.page ?? 1
  const documentsQuery = useQuery(documentsQueryOptions({ status, page }))
  const optionsQuery = useQuery(bankTransactionsOptionsQueryOptions(Route.useRouteContext().queryClient))
  const exportAction = useBankAttachmentExport()
  const { upload, unassign, remove } = useDocumentActions()
  const exportAccounts =
    optionsQuery.data?.accounts.map((account) => ({
      ...account,
      legalEntityName: optionsQuery.data?.entities.find((entity) => entity.id === account.legalEntityId)?.name,
    })) ?? []

  return (
    <DocumentsPage
      status={status}
      page={page}
      documentsQuery={documentsQuery}
      exportAction={exportAction}
      accounts={exportAccounts}
      uploadDocument={upload}
      unassignPending={unassign.isPending}
      removePending={remove.isPending}
      onUnassign={(id) => unassign.mutate({ id })}
      onRemove={(id) => remove.mutate({ id })}
      onStatusChange={(nextStatus) => navigate({ search: { page: 1, status: nextStatus }, replace: true })}
      onPageChange={(nextPage) => navigate({ search: { page: nextPage, status }, replace: true })}
    />
  )
}
