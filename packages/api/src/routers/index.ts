import { publicProcedure, router } from "../index"
import { adminUsersRouter } from "./admin-users"
import { appointmentsRouter } from "./appointments"
import { bankAccountsRouter } from "./bank-accounts"
import { bankStatementAttachmentsRouter } from "./bank-statement-attachments"
import { bankStatementEntriesRouter } from "./bank-statement-entries"
import { cashTransactionsRouter } from "./cash-transactions"
import { customersRouter } from "./customers"
import { dashboardRouter } from "./dashboard"
import { hairAssignedRouter } from "./hair-assigned"
import { hairOrdersRouter } from "./hair-orders"
import { legalEntitiesRouter } from "./legal-entities"
import { notesRouter } from "./notes"
import { personnelRouter } from "./personnel"
import { reportsRouter } from "./reports"
import { roleGroupsRouter } from "./role-groups"
import { salonsRouter } from "./salons"
import { sessionRouter } from "./session"
import { transactionsRouter } from "./transactions"
import { userSettingsRouter } from "./user-settings"

export const appRouter = router({
  adminUsers: adminUsersRouter,
  appointments: appointmentsRouter,
  bankAccounts: bankAccountsRouter,
  bankStatementAttachments: bankStatementAttachmentsRouter,
  bankStatementEntries: bankStatementEntriesRouter,
  cashTransactions: cashTransactionsRouter,
  customers: customersRouter,
  dashboard: dashboardRouter,
  hairAssigned: hairAssignedRouter,
  hairOrders: hairOrdersRouter,
  healthCheck: publicProcedure.query(() => "OK"),
  legalEntities: legalEntitiesRouter,
  notes: notesRouter,
  personnel: personnelRouter,
  reports: reportsRouter,
  roleGroups: roleGroupsRouter,
  salons: salonsRouter,
  session: sessionRouter,
  transactions: transactionsRouter,
  userSettings: userSettingsRouter,
})

export type AppRouter = typeof appRouter
