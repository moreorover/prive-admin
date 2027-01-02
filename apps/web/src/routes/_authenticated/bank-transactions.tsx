import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { useDebouncedCallback } from "use-debounce"

import { useSearchDraft } from "@/lib/use-search-draft"
import { trpc } from "@/utils/trpc"

import { useBankTransactionImport } from "./-actions/bank-transaction-import-actions"
import { BankTransactionsPage } from "./-components/bank-transactions-page"
import {
  bankTransactionsOptionsQueryOptions,
  bankTransactionsQueryOptions,
  bankTransactionsSearchSchema,
  normalizeBankTransactionsAccount,
  normalizeBankTransactionsPage,
  updateBankTransactionsFilters,
} from "./-data/bank-transactions-data"
import {
  useBankEntryAttachmentActions,
  useBankStatementEntryActions,
} from "./legal-entities/$legalEntityId/bank-accounts/-actions/bank-account-actions"

export const Route = createFileRoute("/_authenticated/bank-transactions")({
  component: RouteComponent,
  validateSearch: bankTransactionsSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    const options = context.queryClient.fetchQuery(bankTransactionsOptionsQueryOptions(context.queryClient))
    if (deps.entityId && deps.bankAccountId) {
      const normalized = normalizeBankTransactionsAccount(deps, (await options).accounts)
      if (normalized !== deps) {
        throw redirect({ to: "/bank-transactions", search: normalized, replace: true })
      }
    }
    await Promise.all([
      options,
      context.queryClient.ensureQueryData(bankTransactionsQueryOptions(deps)),
      context.queryClient.ensureQueryData(trpc.bankStatementAttachments.counts.queryOptions()),
    ])
  },
})

function RouteComponent() {
  const importAction = useBankTransactionImport()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { isAdmin, queryClient } = Route.useRouteContext()
  const submitSearch = useDebouncedCallback((q: string) => {
    void navigate({ replace: true, search: (current) => ({ ...current, q: q || undefined, page: 1 }) })
  }, 300)
  const [draft, setDraft] = useSearchDraft(search.q ?? "", submitSearch)
  const optionsQuery = useQuery(bankTransactionsOptionsQueryOptions(queryClient))
  const transactionsQuery = useQuery(bankTransactionsQueryOptions(search))
  const result = transactionsQuery.data
  useEffect(() => {
    if (!result || transactionsQuery.isFetching || transactionsQuery.isError) return
    const next = normalizeBankTransactionsPage(search, result)
    if (next.page !== search.page) void navigate({ search: next, replace: true })
  }, [navigate, result, search, transactionsQuery.isFetching, transactionsQuery.isError])
  const [openAttachmentEntryId, setOpenAttachmentEntryId] = useState<string | null>(null)
  const [uploadingAttachmentEntryId, setUploadingAttachmentEntryId] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string>()
  const [deleting, setDeleting] = useState<string | null>(null)
  const attachmentCounts = useQuery(trpc.bankStatementAttachments.counts.queryOptions())
  const attachmentsQuery = useQuery({
    ...trpc.bankStatementAttachments.list.queryOptions({ entryId: openAttachmentEntryId ?? "", pageSize: 100 }),
    enabled: !!openAttachmentEntryId,
  })
  const unassignedAttachmentsQuery = useQuery({
    ...trpc.bankStatementAttachments.list.queryOptions({ assignmentStatus: "unassigned", pageSize: 100 }),
    enabled: !!openAttachmentEntryId,
  })
  const { ignore, undo, setInternal } = useBankStatementEntryActions({
    onStatusChanged: () => {
      setOpenAttachmentEntryId(null)
    },
  })
  const { assign, remove, unassign, upload } = useBankEntryAttachmentActions()

  const handleUpload = (file: File, entryId: string) => {
    setUploadError(undefined)
    setUploadingAttachmentEntryId(entryId)
    return upload(file, entryId)
      .catch((error: unknown) => {
        setUploadError((error as Error).message)
        notifications.show({ color: "red", message: (error as Error).message })
      })
      .finally(() => setUploadingAttachmentEntryId(null))
  }

  return (
    <BankTransactionsPage
      isAdmin={isAdmin}
      importAction={importAction}
      search={{ ...search, q: draft || undefined }}
      options={optionsQuery.data ?? { entities: [], accounts: [] }}
      result={result}
      isFetching={transactionsQuery.isFetching || optionsQuery.isFetching}
      error={transactionsQuery.error?.message ?? optionsQuery.error?.message ?? null}
      onRetry={() => {
        if (transactionsQuery.isError) void transactionsQuery.refetch()
        if (optionsQuery.isError) void optionsQuery.refetch()
      }}
      review={{
        attachmentCounts: attachmentCounts.data,
        attachments: attachmentsQuery.data?.items.map((row) => row.attachment) ?? [],
        attachmentsLoading: attachmentsQuery.isFetching || unassignedAttachmentsQuery.isFetching,
        unassignedAttachments: unassignedAttachmentsQuery.data?.items.map((row) => row.attachment) ?? [],
        openAttachmentEntryId,
        uploadingAttachmentEntryId,
        assignPending: assign.isPending,
        removePending: remove.isPending,
        unassignPending: unassign.isPending,
        ignorePending: ignore.isPending,
        undoPending: undo.isPending,
        internalPending: setInternal.isPending,
        attachmentError: [
          attachmentsQuery.error?.message,
          unassignedAttachmentsQuery.error?.message,
          uploadError,
          assign.error?.message,
          unassign.error?.message,
          remove.error?.message,
        ].find((message) => message != null),
        deleting,
        onDeleting: (id) => {
          remove.reset()
          setDeleting(id)
        },
        onOpenAttachmentEntryChange: (id) => {
          setDeleting(null)
          setUploadError(undefined)
          assign.reset()
          unassign.reset()
          remove.reset()
          setOpenAttachmentEntryId(id)
        },
        onAssign: (id, entryId) => assign.mutate({ id, entryId }),
        onRemove: (id) => remove.mutate({ id }, { onSuccess: () => setDeleting(null) }),
        onUnassign: (id) => unassign.mutate({ id }),
        onUpload: handleUpload,
        onIgnore: (id) => ignore.mutate({ id }),
        onUndo: (id) => undo.mutate({ id }),
        onSetInternal: (id, isInternal) => setInternal.mutate({ id, isInternal }),
      }}
      onFiltersChange={(filters) => {
        if ("q" in filters) setDraft(filters.q ?? "")
        if ("q" in filters && Object.keys(filters).length === 1) {
          submitSearch(filters.q ?? "")
          return
        }
        submitSearch.cancel()
        setOpenAttachmentEntryId(null)
        return navigate({
          search: (current) =>
            updateBankTransactionsFilters(
              current,
              { q: draft || undefined, ...filters },
              optionsQuery.data?.accounts ?? [],
            ),
        })
      }}
      onPageChange={(page) => {
        submitSearch.cancel()
        setOpenAttachmentEntryId(null)
        return navigate({
          search: (current) => ({ ...current, q: draft || undefined, page: draft !== (search.q ?? "") ? 1 : page }),
        })
      }}
    />
  )
}
