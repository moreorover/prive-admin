import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { apiRoutes } from "./index"

const auth = vi.hoisted(() => ({ api: { getSession: vi.fn() } }))
const services = vi.hoisted(() => ({
  storeUpload: vi.fn(),
  uploadBankStatementAttachment: vi.fn(),
  getBankStatementAttachmentPreviewResponse: vi.fn(),
  exportBankStatementAttachmentsResponse: vi.fn(),
}))

vi.mock("@prive-admin-tanstack/auth", () => ({ auth }))
vi.mock("@prive-admin-tanstack/application/services", () => services)

beforeEach(() => {
  vi.resetAllMocks()
  auth.api.getSession.mockResolvedValue({ user: { id: "user-1" } })
})

describe("file routes", () => {
  it.each([
    ["preview", "Missing id"],
    ["preview?id=", "Missing id"],
    ["export", "Invalid year"],
    ["export?year=1999&month=13", "Invalid year"],
    ["export?year=10000&month=1", "Invalid year"],
    ["export?year=2026.5&month=1", "Invalid year"],
    ["export?year=2026", "Invalid month"],
    ["export?year=2026&month=0", "Invalid month"],
    ["export?year=2026&month=13", "Invalid month"],
    ["export?year=2026&month=1.5", "Invalid month"],
  ])("returns the original validation error for %s", async (path, error) => {
    const response = await apiRoutes.request("/statement-attachments/" + path)
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error })
    expect(services.getBankStatementAttachmentPreviewResponse).not.toHaveBeenCalled()
    expect(services.exportBankStatementAttachmentsResponse).not.toHaveBeenCalled()
  })

  it.each(["/upload", "/statement-attachments/upload"])("rejects a missing file at %s", async (path) => {
    const response = await apiRoutes.request(path, { method: "POST", body: new FormData() })
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: "No file provided" })
  })

  it("uses the first file and treats an empty entry id as unassigned", async () => {
    services.uploadBankStatementAttachment.mockResolvedValue({ id: "attachment-1" })
    const body = new FormData()
    body.append("file", new File(["first"], "first.pdf"))
    body.append("file", "ignored")
    body.set("entryId", "")
    const response = await apiRoutes.request("/statement-attachments/upload", { method: "POST", body })
    expect(response.status).toBe(200)
    expect(services.uploadBankStatementAttachment).toHaveBeenCalledWith(
      expect.objectContaining({ entryId: null, fileName: "first.pdf" }),
    )
  })

  it.each([
    ["/upload", services.storeUpload, 500, "Upload failed"],
    ["/statement-attachments/upload", services.uploadBankStatementAttachment, 500, "Upload failed"],
    ["/statement-attachments/preview?id=missing", services.getBankStatementAttachmentPreviewResponse, 404, "Not found"],
    [
      "/statement-attachments/export?year=2026&month=1",
      services.exportBankStatementAttachmentsResponse,
      500,
      "Export failed",
    ],
  ] as const)("preserves service errors at %s", async (path, service, status, error) => {
    service.mockRejectedValue(new Error("Service failure"))
    const body = new FormData()
    body.set("file", new File(["pdf"], "file.pdf"))
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const response = await apiRoutes.request(path, path.endsWith("/upload") ? { method: "POST", body } : {})
      expect(response.status).toBe(status)
      expect(await response.json()).toEqual({ error })
    } finally {
      log.mockRestore()
    }
  })

  it.each(["/upload", "/statement-attachments/upload"])("rejects text in the file field at %s", async (path) => {
    const body = new FormData()
    body.set("file", "not a file")
    const response = await apiRoutes.request(path, { method: "POST", body })
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: "No file provided" })
  })

  it.each([
    ["/upload", services.storeUpload, { prefix: "uploads" }, { key: "uploads/file" }],
    [
      "/statement-attachments/upload",
      services.uploadBankStatementAttachment,
      { entryId: "entry-1", uploadedById: "user-1", size: 3 },
      { id: "attachment-1" },
    ],
  ] as const)("preserves multipart bytes and metadata at %s", async (path, service, fields, result) => {
    service.mockResolvedValue(result)
    const body = new FormData()
    const bytes = new Uint8Array([0, 128, 255])
    body.set("file", new File([bytes], "file.pdf", { type: "application/pdf" }))
    body.set("entryId", "entry-1")
    const response = await apiRoutes.request(path, { method: "POST", body })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
    expect(service).toHaveBeenCalledExactlyOnceWith({
      ...fields,
      fileName: "file.pdf",
      contentType: "application/pdf",
      body: bytes,
    })
  })

  it("offers a retry when a browser opens a missing attachment", async () => {
    services.getBankStatementAttachmentPreviewResponse.mockRejectedValue(new Error("storage detail"))
    const response = await apiRoutes.request("/statement-attachments/preview?id=missing", {
      headers: { Accept: "text/html,application/xhtml+xml" },
    })
    expect(response.status).toBe(404)
    expect(response.headers.get("content-type")).toContain("text/html")
    expect(response.headers.get("cache-control")).toBe("no-store")
    const page = await response.text()
    expect(page).toContain("Document unavailable")
    expect(page).toContain("Try again")
    expect(page).not.toContain("storage detail")
  })

  it("requests attachment disposition for individual downloads", async () => {
    services.getBankStatementAttachmentPreviewResponse.mockResolvedValue(new Response("pdf"))
    await apiRoutes.request("/statement-attachments/preview?id=doc&download=1")
    expect(services.getBankStatementAttachmentPreviewResponse).toHaveBeenCalledWith("doc", true)
  })

  it("passes the preview id and forwards the file response", async () => {
    services.getBankStatementAttachmentPreviewResponse.mockResolvedValue(
      new Response("pdf", { headers: { "Content-Type": "application/pdf" } }),
    )
    const response = await apiRoutes.request("/statement-attachments/preview?id=a%2Fb&id=ignored")
    expect(services.getBankStatementAttachmentPreviewResponse).toHaveBeenCalledWith("a/b", false)
    expect(response.headers.get("content-type")).toBe("application/pdf")
    expect(await response.text()).toBe("pdf")
  })

  it("uses the first query values and preserves the download header", async () => {
    const path = "/statement-attachments/export?year=2026&month="
    const disposition = 'attachment; filename="files.zip"'
    services.exportBankStatementAttachmentsResponse.mockResolvedValue(
      new Response("zip", { headers: { "Content-Disposition": disposition } }),
    )
    const response = await apiRoutes.request(path + "12&month=13&bankAccountId=account-1&bankAccountId=ignored")
    expect(services.exportBankStatementAttachmentsResponse).toHaveBeenCalledExactlyOnceWith({
      year: 2026,
      month: 12,
      bankAccountId: "account-1",
    })
    expect(response.headers.get("content-disposition")).toBe(disposition)
    expect(await response.text()).toBe("zip")
  })
})
