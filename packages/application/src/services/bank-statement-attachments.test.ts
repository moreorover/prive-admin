import { ZipReader, Uint8ArrayReader, Uint8ArrayWriter } from "@zip.js/zip.js/lib/zip-core-native.js"
import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import {
  assignBankStatementAttachment,
  exportBankStatementAttachmentsResponse,
  getBankStatementAttachmentPreviewResponse,
  listBankStatementAttachments,
  uploadBankStatementAttachment,
} from "./bank-statement-attachments"

const dbMock = vi.hoisted(() => ({
  assignBankStatementAttachment: vi.fn(),
  countBankStatementAttachments: vi.fn(),
  createBankStatementAttachment: vi.fn(),
  deleteBankStatementAttachment: vi.fn(),
  getBankStatementAttachment: vi.fn(),
  getBankStatementEntry: vi.fn(),
  listBankStatementAttachmentExportRows: vi.fn(),
  listBankStatementAttachments: vi.fn(),
  unassignBankStatementAttachment: vi.fn(),
}))

const r2Mock = vi.hoisted(() => ({
  delete: vi.fn(),
  get: vi.fn(),
  put: vi.fn(),
}))

vi.mock("@prive-admin-tanstack/db", () => dbMock)
vi.mock("../r2", () => ({ r2: r2Mock }))

describe("bank statement attachment service", () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it.each([
    ["application/pdf", false, "inline"],
    ["application/pdf", true, "attachment"],
    ["text/html", false, "attachment"],
  ] as const)("serves %s with download=%s as %s", async (contentType, download, disposition) => {
    dbMock.getBankStatementAttachment.mockResolvedValue({ r2Key: "key", contentType, originalName: "Prive ą.pdf" })
    r2Mock.get.mockResolvedValue({ body: new Uint8Array([1, 2, 3]) })
    const response = await getBankStatementAttachmentPreviewResponse("doc", download)
    expect(response.headers.get("content-disposition")).toMatch(new RegExp("^" + disposition + ";"))
    expect(response.headers.get("content-disposition")).toContain("filename*=UTF-8''Prive%20%C4%85.pdf")
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]))
  })

  it("forwards document paging and legal entity scope to the database layer", async () => {
    dbMock.listBankStatementAttachments.mockResolvedValue({ items: [], totalCount: 0 })

    await listBankStatementAttachments({
      legalEntityId: "legal-entity-1",
      pageSize: 25,
      offset: 50,
    })

    expect(dbMock.listBankStatementAttachments).toHaveBeenCalledWith(undefined, {
      legalEntityId: "legal-entity-1",
      assignmentStatus: "all",
      pageSize: 25,
      offset: 50,
    })
  })

  it("forwards document assignment status and paging to the database layer", async () => {
    dbMock.listBankStatementAttachments.mockResolvedValue({ items: [], totalCount: 0 })

    await listBankStatementAttachments({
      assignmentStatus: "assigned",
      pageSize: 50,
      offset: 100,
    })

    expect(dbMock.listBankStatementAttachments).toHaveBeenCalledWith(undefined, {
      assignmentStatus: "assigned",
      pageSize: 50,
      offset: 100,
    })
  })

  it("stores uploaded documents under a stable uploads prefix", async () => {
    dbMock.getBankStatementEntry.mockResolvedValue({
      id: "entry-1",
      date: "2025-03-14",
    })
    dbMock.createBankStatementAttachment.mockImplementation((_, input) => Promise.resolve(input))

    await uploadBankStatementAttachment({
      entryId: "entry-1",
      fileName: "Bank receipt.pdf",
      contentType: "application/pdf",
      size: 3,
      uploadedById: "user-1",
      body: new Uint8Array([1, 2, 3]),
    })

    const putCall = r2Mock.put.mock.calls[0]
    expect(putCall).toBeDefined()

    const [key] = putCall!
    expect(key).toMatch(/^uploads\/[0-9a-f-]+-Bank_receipt\.pdf$/)

    const createCall = dbMock.createBankStatementAttachment.mock.calls[0]
    expect(createCall).toBeDefined()
    expect(createCall![1].r2Key).toBe(key)
  })

  it("assigns an upload without moving its stored object", async () => {
    dbMock.assignBankStatementAttachment.mockImplementation((_, input) =>
      Promise.resolve({
        id: input.id,
        bankStatementEntryId: input.entryId,
      }),
    )

    await assignBankStatementAttachment({ id: "attachment-1", entryId: "entry-1" })

    expect(dbMock.assignBankStatementAttachment).toHaveBeenCalledWith(undefined, {
      id: "attachment-1",
      entryId: "entry-1",
    })
    expect(r2Mock.get).not.toHaveBeenCalled()
    expect(r2Mock.put).not.toHaveBeenCalled()
    expect(r2Mock.delete).not.toHaveBeenCalled()
  })

  it("streams a monthly ZIP with distinct, flat names and preserves both files", async () => {
    dbMock.listBankStatementAttachmentExportRows.mockResolvedValue(
      ["a", "b"].map((r2Key) => ({
        attachment: { r2Key, originalName: "folder/receipt.pdf" },
        entry: { date: "2024-02-29", counterpartyName: "Coffee House" },
      })),
    )
    r2Mock.get.mockResolvedValueOnce(new Response("first")).mockResolvedValueOnce(new Response("second"))
    const response = await exportBankStatementAttachmentsResponse({ year: 2024, month: 2, bankAccountId: "bank" })
    expect(dbMock.listBankStatementAttachmentExportRows).toHaveBeenCalledWith(undefined, {
      start: "2024-02-01",
      end: "2024-02-29",
      bankAccountId: "bank",
    })
    expect(response.headers.get("content-type")).toBe("application/zip")
    expect(response.headers.get("content-disposition")).toContain("bank-statements-2024-02.zip")
    const zip = new ZipReader(new Uint8ArrayReader(new Uint8Array(await response.arrayBuffer())), {
      useWebWorkers: false,
    })
    const entries = await zip.getEntries()
    expect(entries.map((entry) => entry.filename)).toEqual([
      "2024-02-29_Coffee_House_folder_receipt.pdf",
      "2_2024-02-29_Coffee_House_folder_receipt.pdf",
    ])
    const contents = []
    for (const entry of entries) {
      if (!entry.directory)
        contents.push(new TextDecoder().decode(await entry.getData(new Uint8ArrayWriter(), { checkSignature: true })))
    }
    await zip.close()
    expect(contents).toEqual(["first", "second"])
  })

  it("distinguishes an empty selection from a missing stored file", async () => {
    const input = { year: 2026, month: 5, bankAccountId: "bank" }
    dbMock.listBankStatementAttachmentExportRows.mockResolvedValueOnce([])
    const empty = await exportBankStatementAttachmentsResponse(input)
    expect(empty.status).toBe(404)
    expect(await empty.text()).toContain("No documents")
    expect(r2Mock.get).not.toHaveBeenCalled()
    dbMock.listBankStatementAttachmentExportRows.mockResolvedValueOnce([{ attachment: { r2Key: "missing" } }])
    r2Mock.get.mockResolvedValueOnce(null)
    const missing = await exportBankStatementAttachmentsResponse(input)
    expect(missing.status).toBe(409)
    expect(await missing.text()).toContain("missing from storage")
  })

  it.each([null, new Error("R2 unavailable")])(
    "aborts an incomplete ZIP when a later file fails: %s",
    async (failure) => {
      dbMock.listBankStatementAttachmentExportRows.mockResolvedValue(
        ["ok", "broken"].map((r2Key) => ({
          attachment: { r2Key, originalName: "receipt.pdf" },
          entry: { date: "2026-05-01" },
        })),
      )
      r2Mock.get.mockResolvedValueOnce(new Response("first"))
      if (failure) r2Mock.get.mockRejectedValueOnce(failure)
      else r2Mock.get.mockResolvedValueOnce(null)
      const response = await exportBankStatementAttachmentsResponse({ year: 2026, month: 5 })
      await expect(response.arrayBuffer()).rejects.toThrow(failure?.message ?? "An attachment is unavailable")
    },
  )
})
