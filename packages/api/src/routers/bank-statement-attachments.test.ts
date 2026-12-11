import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { bankStatementAttachmentsRouter } from "./bank-statement-attachments"

const servicesMock = vi.hoisted(() => ({
  assignBankStatementAttachment: vi.fn(),
  countBankStatementAttachments: vi.fn(),
  deleteBankStatementAttachmentFile: vi.fn(),
  getBankStatementAttachment: vi.fn(),
  listBankStatementAttachments: vi.fn(),
  unassignBankStatementAttachment: vi.fn(),
}))

vi.mock("@prive-admin-tanstack/application/services", () => servicesMock)

const ctx = { session: { user: { id: "user-1", role: "admin" } } } as never

describe("bank statement attachments router", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists documents filtered by legal entity in the standard page envelope", async () => {
    const caller = bankStatementAttachmentsRouter.createCaller(ctx)
    const rows = [{ attachment: { id: "attachment-1" }, entry: { id: "entry-1" }, bankAccount: { id: "account-1" } }]
    servicesMock.listBankStatementAttachments.mockResolvedValue({ items: rows, totalCount: 42 })

    const result = await caller.list({
      legalEntityId: "legal-entity-1",
      page: 3,
      pageSize: 10,
    })

    expect(result).toEqual({ items: rows, page: 3, pageSize: 10, totalCount: 42 })
    expect(servicesMock.listBankStatementAttachments).toHaveBeenCalledWith({
      assignmentStatus: "all",
      legalEntityId: "legal-entity-1",
      pageSize: 10,
      offset: 20,
    })
  })

  it("lists documents by assignment status in the standard page envelope", async () => {
    const caller = bankStatementAttachmentsRouter.createCaller(ctx)
    const rows = [
      {
        attachment: { id: "attachment-1" },
        assignmentState: "assigned",
        entry: { id: "entry-1" },
        bankAccount: { id: "bank-account-1" },
        legalEntity: { id: "legal-entity-1", name: "Prive LT" },
      },
    ]
    servicesMock.listBankStatementAttachments.mockResolvedValue({ items: rows, totalCount: 12 })

    const result = await caller.list({
      assignmentStatus: "assigned",
      page: 2,
      pageSize: 10,
    })

    expect(result).toEqual({ items: rows, page: 2, pageSize: 10, totalCount: 12 })
    expect(servicesMock.listBankStatementAttachments).toHaveBeenCalledWith({
      assignmentStatus: "assigned",
      pageSize: 10,
      offset: 10,
    })
  })

  it("uses the backend default page size for list queries", async () => {
    const caller = bankStatementAttachmentsRouter.createCaller(ctx)
    servicesMock.listBankStatementAttachments.mockResolvedValue({ items: [], totalCount: 0 })

    const result = await caller.list({})

    expect(result).toEqual({ items: [], page: 1, pageSize: 10, totalCount: 0 })
    expect(servicesMock.listBankStatementAttachments).toHaveBeenCalledWith({
      assignmentStatus: "all",
      pageSize: 10,
      offset: 0,
    })
  })

  it("gets a document by id", async () => {
    const caller = bankStatementAttachmentsRouter.createCaller(ctx)
    const row = { id: "attachment-1", originalName: "receipt.pdf", bankStatementEntryId: null }
    servicesMock.getBankStatementAttachment.mockResolvedValue(row)

    await expect(caller.get({ id: "attachment-1" })).resolves.toBe(row)
    expect(servicesMock.getBankStatementAttachment).toHaveBeenCalledWith("attachment-1")
  })
})
