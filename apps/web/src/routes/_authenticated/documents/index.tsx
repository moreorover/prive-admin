import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"

import { useBankAttachmentExport } from "../-actions/bank-attachment-export-actions"
import { bankTransactionsOptionsQueryOptions } from "../-data/bank-transactions-data"
import { useDocumentActions } from "./-actions/document-actions"
import { DocumentsPage } from "./-components/index-page"
import { documentsQueryOptions, PAGE_SIZE, searchSchema } from "./-data/index-data"

export const Route = createFileRoute("/_authenticated/documents/")({
  component: RouteComponent,
  validateSearch: searchSchema,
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
  const [deleting, setDeleting] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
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
      onRetry={() => void documentsQuery.refetch()}
      exportAction={exportAction}
      accounts={exportAccounts}
      deleting={deleting}
      onDeleting={(id) => {
        remove.reset()
        setDeleting(id)
      }}
      removeError={remove.error?.message}
      busy={busy}
      uploadDocument={async (file) => {
        setBusy(true)
        await upload(file)
          .catch((e) => {
            notifications.show({ color: "red", message: (e as Error).message })
          })
          .finally(() => setBusy(false))
      }}
      unassignPending={unassign.isPending}
      removePending={remove.isPending}
      onUnassign={(id) => unassign.mutate({ id })}
      onRemove={(id) => remove.mutate({ id }, { onSuccess: () => setDeleting(null) })}
      onStatusChange={(nextStatus) => navigate({ search: { page: 1, status: nextStatus }, replace: true })}
      onPageChange={(nextPage) => navigate({ search: { page: nextPage, status }, replace: true })}
    />
  )
}
