import { lazy } from "react"

export const StatementImport = lazy(async () => ({ default: (await import("./transaction-files")).StatementImport }))
export const TransactionFiles = lazy(async () => ({ default: (await import("./transaction-files")).TransactionFiles }))
