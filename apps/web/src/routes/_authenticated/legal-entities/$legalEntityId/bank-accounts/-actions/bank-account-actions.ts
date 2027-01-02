import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { type Currency } from "@/lib/currency"
import { bankTransactionsOptionsQueryOptions } from "@/routes/_authenticated/-data/bank-transactions-data"
import { useDocumentActions } from "@/routes/_authenticated/documents/-actions/document-actions"
import { trpc } from "@/utils/trpc"

export type BankAccountFormValues = {
  legalEntityId: string
  iban: string
  currency: Currency
  bankName: string
  swift: string
  displayName: string
}

type SavedBankAccountValues = {
  legalEntityId: string
  iban: string
  currency: Currency
  bankName?: string | null
  swift?: string | null
  displayName: string
}

export function useBankStatementEntryActions({
  onImported,
  onStatusChanged,
}: {
  onImported?: (result: { accountIban: string; total: number; inserted: number; skipped: number }) => void
  onStatusChanged?: () => void
}) {
  const queryClient = useQueryClient()

  const invalidateEntries = async () => {
    const queryKey = trpc.bankStatementEntries.list.queryKey()
    // The loader reuses inactive pages even when stale, so discard their outdated rows.
    queryClient.removeQueries({ queryKey, type: "inactive" })
    await queryClient.invalidateQueries({ queryKey })
  }

  const importCsv = useMutation({
    ...trpc.bankStatementEntries.importCsv.mutationOptions(),
    onSuccess: async (result) => {
      onImported?.(result)
      notifications.show({
        color: "green",
        message: `Imported ${result.inserted} new entries (${result.skipped} duplicates skipped)`,
      })
      await invalidateEntries()
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  const ignore = useMutation({
    ...trpc.bankStatementEntries.ignore.mutationOptions(),
    onSuccess: async () => {
      onStatusChanged?.()
      notifications.show({ id: "bank-review", color: "yellow", message: "Marked as ignored" })
      await invalidateEntries()
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  const undo = useMutation({
    ...trpc.bankStatementEntries.undo.mutationOptions(),
    onSuccess: async () => {
      onStatusChanged?.()
      notifications.show({ id: "bank-review", color: "green", message: "Restored to pending" })
      await invalidateEntries()
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  const setInternal = useMutation({
    ...trpc.bankStatementEntries.setInternal.mutationOptions(),
    onSuccess: async (_, values) => {
      onStatusChanged?.()
      notifications.show({
        id: "bank-review",
        color: "green",
        message: values.isInternal ? "Marked as internal" : "Unmarked as internal",
      })
      await Promise.all([
        invalidateEntries(),
        queryClient.invalidateQueries({ queryKey: trpc.reports.bankAccountMonthlyBreakdown.queryKey() }),
      ])
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  return { importCsv, ignore, undo, setInternal }
}

export function useBankEntryAttachmentActions() {
  const { invalidateDocuments, remove, unassign, upload } = useDocumentActions()
  const assign = useMutation({
    ...trpc.bankStatementAttachments.assign.mutationOptions(),
    onSuccess: async (_, { id }) => {
      notifications.show({ color: "green", message: "Attached" })
      await invalidateDocuments(id)
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  return { assign, remove, unassign, upload: (file: File, entryId: string) => upload(file, { entryId }) }
}

export function useBankAccountActions({
  bankAccountId,
  onCreated,
  onUpdated,
}: {
  bankAccountId?: string
  onCreated?: (values: SavedBankAccountValues) => void
  onUpdated?: (values: SavedBankAccountValues) => void
}) {
  const queryClient = useQueryClient()

  const refreshAccountViews = async () => {
    await queryClient.invalidateQueries({ queryKey: trpc.legalEntities.list.queryKey({ includeBankAccounts: true }) })
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.reports.bankAccountMonthlyBreakdown.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.bankStatementEntries.list.queryKey() }),
      queryClient.invalidateQueries({ queryKey: bankTransactionsOptionsQueryOptions(queryClient).queryKey }),
    ])
  }
  const update = useMutation({
    ...trpc.bankAccounts.update.mutationOptions(),
    onSuccess: async (_, values) => {
      notifications.show({ color: "green", message: "Saved" })
      await Promise.all([
        bankAccountId
          ? queryClient.invalidateQueries({
              queryKey: trpc.bankAccounts.get.queryOptions({ id: bankAccountId }).queryKey,
            })
          : Promise.resolve(),
        queryClient.invalidateQueries({ queryKey: trpc.legalEntities.get.queryKey() }),
      ])
      await refreshAccountViews()
      onUpdated?.(values)
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  const create = useMutation({
    ...trpc.bankAccounts.create.mutationOptions(),
    onSuccess: async (_, values) => {
      notifications.show({ color: "green", message: "Saved" })
      await queryClient.invalidateQueries({ queryKey: trpc.legalEntities.get.queryKey() })
      await refreshAccountViews()
      onCreated?.(values)
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  return { create, update }
}
