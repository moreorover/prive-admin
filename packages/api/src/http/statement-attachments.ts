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
    return await getBankStatementAttachmentPreviewResponse(query.id, query.download === "1")
  } catch {
    if (c.req.header("Accept")?.includes("text/html")) {
      return c.html(
        `<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Document unavailable</title>
        <main style="max-width:36rem;margin:10vh auto;padding:1rem;font:1rem/1.5 system-ui">
          <h1>Document unavailable</h1>
          <p>We couldn't open this file. If the problem continues, ask the uploader to attach it again.</p>
          <a href="">Try again</a>
        </main></html>`,
        404,
        { "Cache-Control": "no-store", Vary: "Accept" },
      )
    }
    return c.json({ error: "Not found" }, 404, { Vary: "Accept" })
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
