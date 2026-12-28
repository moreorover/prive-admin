import {
  exportBankStatementAttachmentsResponse,
  getBankStatementAttachmentPreviewResponse,
  uploadBankStatementAttachment,
} from "@prive-admin-tanstack/application/services"
import { Hono } from "hono"
import { defineHandler } from "hono/handler"

import { requireSession } from "./session"
import { exportQuery, parseUpload, previewQuery } from "./validation"

export const statementAttachmentRoutes = new Hono()

statementAttachmentRoutes.post(
  "/upload",
  defineHandler(requireSession, async (c) => {
    const upload = parseUpload(await c.req.formData())
    if (!upload.success) return c.json({ error: "No file provided" }, 400)
    const { entryId, file } = upload.data

    try {
      const row = await uploadBankStatementAttachment({
        entryId,
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
        size: file.size,
        uploadedById: c.var.session.user.id,
        body: new Uint8Array(await file.arrayBuffer()),
      })
      return c.json(row)
    } catch (error) {
      console.error("[statement-attachment upload]", error)
      return c.json({ error: "Upload failed" }, 500)
    }
  }),
)

const preview = defineHandler({
  query(value, c) {
    const result = previewQuery.safeParse(value)
    return result.success ? result.data : c.json({ error: "Missing id" }, 400)
  },
})(requireSession, async (c, { query }) => {
  try {
    return await getBankStatementAttachmentPreviewResponse(query.id)
  } catch {
    return c.json({ error: "Not found" }, 404)
  }
})

const exportAttachments = defineHandler({
  query(value, c) {
    const result = exportQuery.safeParse(value)
    if (result.success) return result.data
    const error = result.error.issues[0]?.path[0] === "year" ? "Invalid year" : "Invalid month"
    return c.json({ error }, 400)
  },
})(requireSession, async (c, { query }) => {
  try {
    return await exportBankStatementAttachmentsResponse(query)
  } catch (error) {
    console.error("[statement-attachment export]", error)
    return c.json({ error: "Export failed" }, 500)
  }
})

statementAttachmentRoutes.get("/preview", preview)
statementAttachmentRoutes.get("/export", exportAttachments)
