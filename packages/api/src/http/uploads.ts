import { storeUpload } from "@prive-admin-tanstack/application/services"
import { Hono } from "hono"
import { defineHandler } from "hono/handler"

import { requireSession } from "./session"
import { parseUpload } from "./validation"

export const uploadRoutes = new Hono()

uploadRoutes.post(
  "/upload",
  defineHandler(requireSession, async (c) => {
    const upload = parseUpload(await c.req.formData())
    if (!upload.success) return c.json({ error: "No file provided" }, 400)
    const { file } = upload.data

    try {
      const body = new Uint8Array(await file.arrayBuffer())
      const result = await storeUpload({
        prefix: "uploads",
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
        body,
      })
      return c.json(result)
    } catch (error) {
      console.error("[upload]", error)
      return c.json({ error: "Upload failed" }, 500)
    }
  }),
)
