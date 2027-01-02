import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { trpc } from "@/utils/trpc"

export function useDocumentActions() {
  const queryClient = useQueryClient()

  const invalidateDocuments = async (id?: string) => {
    // ensureQueryData reuses even stale details when reopening the match route.
    if (id) {
      const queryKey = trpc.bankStatementAttachments.get.queryKey({ id })
      queryClient.removeQueries({ queryKey, type: "inactive" })
      await queryClient.invalidateQueries({ queryKey })
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.bankStatementAttachments.list.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.bankStatementAttachments.counts.queryKey() }),
    ])
  }

  const unassign = useMutation({
    ...trpc.bankStatementAttachments.unassign.mutationOptions(),
    onSuccess: async (_, { id }) => {
      notifications.show({ color: "green", message: "Unassigned" })
      await invalidateDocuments(id)
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  const remove = useMutation({
    ...trpc.bankStatementAttachments.delete.mutationOptions(),
    onSuccess: async (_, { id }) => {
      notifications.show({ color: "green", message: "Deleted" })
      await invalidateDocuments(id)
    },
    onError: (err) => notifications.show({ color: "red", message: err.message }),
  })

  const upload = async (file: File, input?: { entryId?: string }) => {
    const fd = new FormData()
    if (input?.entryId) fd.append("entryId", input.entryId)
    fd.append("file", file)
    const res = await fetch("/api/statement-attachments/upload", {
      method: "POST",
      body: fd,
      credentials: "include",
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(body.error || `Upload failed (${res.status})`)
    }
    notifications.show({ color: "green", message: "Uploaded" })
    await invalidateDocuments()
  }

  return { invalidateDocuments, remove, unassign, upload }
}
