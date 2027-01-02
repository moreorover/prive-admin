import { useEffect, useRef, useState } from "react"

async function downloadAttachments(bankAccountId: string, month: Date, signal: AbortSignal) {
  if (!bankAccountId.trim() || Number.isNaN(month.getTime())) {
    throw new Error("Select a bank account and month to export")
  }
  const year = month.getFullYear()
  const monthNumber = month.getMonth() + 1
  const params = new URLSearchParams({ bankAccountId, year: String(year), month: String(monthNumber) })
  const response = await fetch(`/api/statement-attachments/export?${params}`, { credentials: "include", signal })
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error || `Export failed (${response.status})`)
  }
  if (response.headers.get("content-type")?.split(";")[0] !== "application/zip") {
    throw new Error("The server did not return a ZIP. Please try again.")
  }
  const blob = await response.blob().catch(() => {
    throw new Error("The ZIP could not be completed. Check the documents and try again.")
  })
  signal.throwIfAborted()
  return { name: `bank-statements-${year}-${String(monthNumber).padStart(2, "0")}.zip`, blob }
}

// Invoked by route owners; components only select the account/month and emit an event.
export function useBankAttachmentExport() {
  const [error, setError] = useState<string>()
  const [archive, setArchive] = useState<{ name: string; blob: Blob }>()
  const inFlight = useRef<AbortController | null>(null)
  useEffect(() => () => inFlight.current?.abort(), [])
  const clearFeedback = () => {
    setError(undefined)
    setArchive(undefined)
  }
  const [pending, setPending] = useState(false)
  const onExport = async (bankAccountId: string, month: Date) => {
    if (inFlight.current) return
    inFlight.current = new AbortController()
    clearFeedback()
    setPending(true)
    await downloadAttachments(bankAccountId, month, inFlight.current.signal)
      .then(setArchive)
      .catch((error: unknown) => {
        const message = (error instanceof Error && error.message) || "Download failed. Please try again."
        setError(message)
      })
      .finally(() => {
        inFlight.current = null
        setPending(false)
      })
  }
  return { pending, onExport, error, archive, clearFeedback }
}
