import { storeUpload } from "@prive-admin-tanstack/application/services"
import { Hono } from "hono"

import { requireSession } from "./session"

export const uploadRoutes = new Hono()

uploadRoutes.post("/upload", requireSession, async (c) => {
  const formData = await c.req.formData()
  const file = formData.get("file")
  if (!file || typeof file === "string") return c.json({ error: "No file provided" }, 400)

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
})
