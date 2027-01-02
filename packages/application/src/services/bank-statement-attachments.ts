import {
  createBankStatementAttachment as insertBankStatementAttachment,
  assignBankStatementAttachment as patchAssignBankStatementAttachment,
  countBankStatementAttachments as fetchBankStatementAttachmentCounts,
  getBankStatementAttachment as findBankStatementAttachment,
  getBankStatementEntry as findBankStatementEntry,
  deleteBankStatementAttachment as removeBankStatementAttachment,
  listBankStatementAttachmentExportRows as fetchBankStatementAttachmentExportRows,
  listBankStatementAttachments as fetchBankStatementAttachments,
  unassignBankStatementAttachment as patchUnassignBankStatementAttachment,
} from "@prive-admin-tanstack/db"
import { ZipWriter } from "@zip.js/zip.js/lib/zip-core-native.js"
import { randomUUID } from "node:crypto"

import { notFound, unexpectedError } from "../errors"
import { r2 } from "../r2"

const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024
const INLINE_SAFE_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "text/plain",
  "text/csv",
])

export async function listBankStatementAttachments(input: {
  assignmentStatus?: "assigned" | "unassigned" | "all"
  pageSize: number
  offset: number
  entryId?: string
  legalEntityId?: string
}) {
  return fetchBankStatementAttachments(undefined, {
    ...input,
    assignmentStatus: input.assignmentStatus ?? "all",
  })
}

export async function countBankStatementAttachments() {
  return fetchBankStatementAttachmentCounts(undefined)
}

export async function createBankStatementAttachment(input: {
  id: string
  bankStatementEntryId: string | null
  r2Key: string
  originalName: string
  contentType: string
  size: number
  uploadedById: string
}) {
  const row = await insertBankStatementAttachment(undefined, input)
  if (!row) throw unexpectedError("Failed to create bank statement attachment")
  return row
}

export async function uploadBankStatementAttachment(input: {
  entryId: string | null
  fileName: string
  contentType: string
  size: number
  uploadedById: string
  body: Uint8Array
}) {
  if (input.size > MAX_ATTACHMENT_BYTES) {
    throw new Error(`File exceeds ${MAX_ATTACHMENT_BYTES} bytes`)
  }

  if (input.entryId) {
    const entry = await findBankStatementEntry(undefined, input.entryId)
    if (!entry) throw notFound("Statement entry not found")
  }

  const safeName = input.fileName.replace(/[^\w.-]+/g, "_")
  const attachmentId = randomUUID()
  const key = `uploads/${attachmentId}-${safeName}`

  try {
    await r2.put(key, input.body, { httpMetadata: { contentType: input.contentType } })
  } catch (error) {
    throw unexpectedError("Failed to upload bank statement attachment", error)
  }

  const row = await insertBankStatementAttachment(undefined, {
    id: attachmentId,
    bankStatementEntryId: input.entryId,
    r2Key: key,
    originalName: input.fileName,
    contentType: input.contentType,
    size: input.size,
    uploadedById: input.uploadedById,
  })
  if (!row) throw unexpectedError("Failed to create bank statement attachment")
  return row
}

export async function getBankStatementAttachment(id: string) {
  const row = await findBankStatementAttachment(undefined, id)
  if (!row) throw notFound("Attachment not found")
  return row
}

export async function getBankStatementAttachmentPreview(id: string) {
  const row = await getBankStatementAttachment(id)
  const object = await r2.get(row.r2Key)
  return { row, body: object?.body ?? null }
}

export async function getBankStatementAttachmentPreviewResponse(id: string, download = false) {
  const preview = await getBankStatementAttachmentPreview(id)
  if (!preview.body) throw new Error("Empty body")

  const contentType = preview.row.contentType || "application/octet-stream"
  const disposition = !download && INLINE_SAFE_TYPES.has(contentType) ? "inline" : "attachment"
  const filename = encodeURIComponent(preview.row.originalName)

  return new Response(preview.body, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `${disposition}; filename="${filename}"; filename*=UTF-8''${filename}`,
      "Cache-Control": "private, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

export async function assignBankStatementAttachment(input: { id: string; entryId: string }) {
  const row = await patchAssignBankStatementAttachment(undefined, input)
  if (!row) throw notFound("Entry not found")
  return row
}

export async function unassignBankStatementAttachment(id: string) {
  const row = await patchUnassignBankStatementAttachment(undefined, id)
  if (!row) throw notFound("Attachment not found")
  return row
}

export async function deleteBankStatementAttachment(id: string) {
  const row = await removeBankStatementAttachment(undefined, id)
  if (!row) throw notFound("Attachment not found")
  return row
}

export async function deleteBankStatementAttachmentFile(id: string) {
  const row = await getBankStatementAttachment(id)
  try {
    await r2.delete(row.r2Key)
  } catch (error) {
    throw unexpectedError("Failed to delete bank statement attachment file", error)
  }

  await deleteBankStatementAttachment(id)
  return row
}

export async function listBankStatementAttachmentExportRows(input: {
  start: string
  end: string
  bankAccountId?: string
}) {
  return fetchBankStatementAttachmentExportRows(undefined, input)
}

async function writeAttachmentZip(
  rows: Awaited<ReturnType<typeof listBankStatementAttachmentExportRows>>,
  firstBody: ReadableStream<Uint8Array>,
  output: WritableStream<Uint8Array>,
) {
  const zip = new ZipWriter(output, { useWebWorkers: false, bufferedWrite: false })
  const names = new Set<string>()
  // Finish each entry before opening the next R2 body to bound memory and open connections.
  for (const [index, { attachment, entry }] of rows.entries()) {
    const body = index === 0 ? firstBody : (await r2.get(attachment.r2Key))?.body
    if (!body) throw new Error("An attachment is unavailable")

    const counterparty = (entry.counterpartyName ?? "").replace(/[^\w.-]+/g, "_").slice(0, 60) || "unknown"
    const base = `${entry.date}_${counterparty}_${attachment.originalName}`.replace(/[\\/]/g, "_")
    let name = base
    for (let i = 2; names.has(name); i++) name = `${i}_${base}`
    names.add(name)
    await zip.add(name, body)
  }
  await zip.close()
}

function pad2(n: number) {
  return String(n).padStart(2, "0")
}

function lastDay(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export async function exportBankStatementAttachmentsResponse(input: {
  year: number
  month: number
  bankAccountId?: string
}) {
  const start = `${input.year}-${pad2(input.month)}-01`
  const end = `${input.year}-${pad2(input.month)}-${pad2(lastDay(input.year, input.month))}`
  const rows = await listBankStatementAttachmentExportRows({ start, end, bankAccountId: input.bankAccountId })
  if (!rows.length) {
    return Response.json(
      { error: "No documents are attached to transactions for this account and month." },
      { status: 404 },
    )
  }
  const first = await r2.get(rows[0]!.attachment.r2Key)
  if (!first?.body) {
    return Response.json({ error: "A document is missing from storage. No ZIP was created." }, { status: 409 })
  }
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>()
  void writeAttachmentZip(rows, first.body, writable).catch((error) => writable.abort(error))
  const filename = `bank-statements-${input.year}-${pad2(input.month)}.zip`

  return new Response(readable, {
    headers: {
      "Content-Type": "application/zip",
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
