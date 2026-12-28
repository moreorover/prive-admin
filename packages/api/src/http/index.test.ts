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

  it("passes the preview id and forwards the file response", async () => {
    services.getBankStatementAttachmentPreviewResponse.mockResolvedValue(
      new Response("pdf", { headers: { "Content-Type": "application/pdf" } }),
    )
    const response = await apiRoutes.request("/statement-attachments/preview?id=a%2Fb")
    expect(services.getBankStatementAttachmentPreviewResponse).toHaveBeenCalledWith("a/b")
    expect(response.headers.get("content-type")).toBe("application/pdf")
    expect(await response.text()).toBe("pdf")
  })

  it("validates the month before exporting and preserves the download header", async () => {
    const path = "/statement-attachments/export?year=2026&month="
    expect((await apiRoutes.request(path + "13")).status).toBe(400)
    const disposition = 'attachment; filename="files.zip"'
    services.exportBankStatementAttachmentsResponse.mockResolvedValue(
      new Response("zip", { headers: { "Content-Disposition": disposition } }),
    )
    const response = await apiRoutes.request(path + "12&bankAccountId=account-1")
    expect(services.exportBankStatementAttachmentsResponse).toHaveBeenCalledExactlyOnceWith({
      year: 2026,
      month: 12,
      bankAccountId: "account-1",
    })
    expect(response.headers.get("content-disposition")).toBe(disposition)
    expect(await response.text()).toBe("zip")
  })
})
