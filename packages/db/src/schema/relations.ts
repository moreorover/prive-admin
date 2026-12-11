import { relations } from "drizzle-orm"

import { appointment, personnelOnAppointments } from "./appointment"
import { user, session, account } from "./auth"
import { roleGroup, roleGroupPermission, userRoleGroup } from "./authorization"
import { bankAccount } from "./bank-account"
import { bankStatementAttachment } from "./bank-statement-attachment"
import { bankStatementEntry } from "./bank-statement-entry"
import { cashTransaction } from "./cash-transaction"
import { customer } from "./customer"
import { hairAssigned, hairOrder } from "./hair"
import { legalEntity } from "./legal-entity"
import { note } from "./note"
import { order, orderItem } from "./order"
import { personnel } from "./personnel"
import { product, productVariant } from "./product"
import { salon } from "./salon"
import { transaction } from "./transaction"
import { userSettings } from "./user-settings"

// Auth relations
export const userRelations = relations(user, ({ one, many }) => ({
  sessions: many(session),
  accounts: many(account),
  hairOrdersCreated: many(hairOrder),
  hairAssignedCreated: many(hairAssigned),
  notesCreated: many(note),
  cashTransactionsCreated: many(cashTransaction),
  settings: one(userSettings, { fields: [user.id], references: [userSettings.userId] }),
  roleGroups: many(userRoleGroup, { relationName: "assignedRoleGroups" }),
}))

export const roleGroupRelations = relations(roleGroup, ({ many }) => ({
  permissions: many(roleGroupPermission),
  users: many(userRoleGroup),
}))

export const roleGroupPermissionRelations = relations(roleGroupPermission, ({ one }) => ({
  roleGroup: one(roleGroup, { fields: [roleGroupPermission.roleGroupId], references: [roleGroup.id] }),
}))

export const userRoleGroupRelations = relations(userRoleGroup, ({ one }) => ({
  user: one(user, { fields: [userRoleGroup.userId], references: [user.id], relationName: "assignedRoleGroups" }),
  roleGroup: one(roleGroup, { fields: [userRoleGroup.roleGroupId], references: [roleGroup.id] }),
  assignedBy: one(user, {
    fields: [userRoleGroup.assignedById],
    references: [user.id],
    relationName: "assignedRoleGroupsBy",
  }),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}))

// Customer relations
export const customerRelations = relations(customer, ({ one, many }) => ({
  personnel: one(personnel),
  orders: many(order),
  transactions: many(transaction),
  appointmentsAsCustomer: many(appointment, { relationName: "appointmentClient" }),
  appointmentsAsMaster: many(appointment, { relationName: "appointmentMaster" }),
  appointmentsAsPersonnel: many(personnelOnAppointments),
  hairOrders: many(hairOrder),
  hairAssigned: many(hairAssigned),
  notes: many(note),
  cashTransactions: many(cashTransaction),
}))

// Personnel relations
export const personnelRelations = relations(personnel, ({ one }) => ({
  customer: one(customer, { fields: [personnel.customerId], references: [customer.id] }),
}))

// Product relations
export const productRelations = relations(product, ({ many }) => ({
  variants: many(productVariant),
}))

export const productVariantRelations = relations(productVariant, ({ one, many }) => ({
  product: one(product, { fields: [productVariant.productId], references: [product.id] }),
  items: many(orderItem),
}))

// Order relations
export const orderRelations = relations(order, ({ one, many }) => ({
  customer: one(customer, { fields: [order.customerId], references: [customer.id] }),
  items: many(orderItem),
  transactions: many(transaction),
}))

export const orderItemRelations = relations(orderItem, ({ one }) => ({
  order: one(order, { fields: [orderItem.orderId], references: [order.id] }),
  productVariant: one(productVariant, { fields: [orderItem.productVariantId], references: [productVariant.id] }),
}))

// Appointment relations
export const appointmentRelations = relations(appointment, ({ one, many }) => ({
  client: one(customer, {
    fields: [appointment.clientId],
    references: [customer.id],
    relationName: "appointmentClient",
  }),
  master: one(customer, {
    fields: [appointment.masterId],
    references: [customer.id],
    relationName: "appointmentMaster",
  }),
  salon: one(salon, { fields: [appointment.salonId], references: [salon.id] }),
  personnel: many(personnelOnAppointments),
  transactions: many(transaction),
  hairAssigned: many(hairAssigned),
  notes: many(note),
}))

export const personnelOnAppointmentsRelations = relations(personnelOnAppointments, ({ one }) => ({
  appointment: one(appointment, { fields: [personnelOnAppointments.appointmentId], references: [appointment.id] }),
  personnel: one(customer, { fields: [personnelOnAppointments.personnelId], references: [customer.id] }),
}))

// Transaction relations
export const transactionRelations = relations(transaction, ({ one }) => ({
  customer: one(customer, { fields: [transaction.customerId], references: [customer.id] }),
  order: one(order, { fields: [transaction.orderId], references: [order.id] }),
  appointment: one(appointment, { fields: [transaction.appointmentId], references: [appointment.id] }),
}))

export const cashTransactionRelations = relations(cashTransaction, ({ one }) => ({
  customer: one(customer, { fields: [cashTransaction.customerId], references: [customer.id] }),
  createdBy: one(user, { fields: [cashTransaction.createdById], references: [user.id] }),
}))

// Hair relations
export const hairOrderRelations = relations(hairOrder, ({ one, many }) => ({
  customer: one(customer, { fields: [hairOrder.customerId], references: [customer.id] }),
  createdBy: one(user, { fields: [hairOrder.createdById], references: [user.id] }),
  hairAssigned: many(hairAssigned),
  notes: many(note),
}))

export const hairAssignedRelations = relations(hairAssigned, ({ one }) => ({
  appointment: one(appointment, { fields: [hairAssigned.appointmentId], references: [appointment.id] }),
  hairOrder: one(hairOrder, { fields: [hairAssigned.hairOrderId], references: [hairOrder.id] }),
  client: one(customer, { fields: [hairAssigned.clientId], references: [customer.id] }),
  createdBy: one(user, { fields: [hairAssigned.createdById], references: [user.id] }),
}))

// Note relations
export const noteRelations = relations(note, ({ one }) => ({
  customer: one(customer, { fields: [note.customerId], references: [customer.id] }),
  appointment: one(appointment, { fields: [note.appointmentId], references: [appointment.id] }),
  hairOrder: one(hairOrder, { fields: [note.hairOrderId], references: [hairOrder.id] }),
  createdBy: one(user, { fields: [note.createdById], references: [user.id] }),
}))

// UserSettings relations
export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(user, { fields: [userSettings.userId], references: [user.id] }),
}))

// Legal entity relations
export const legalEntityRelations = relations(legalEntity, ({ many }) => ({
  bankAccounts: many(bankAccount),
}))

// Salon relations
export const salonRelations = relations(salon, ({ many }) => ({
  appointments: many(appointment),
}))

// Bank account relations
export const bankAccountRelations = relations(bankAccount, ({ one, many }) => ({
  legalEntity: one(legalEntity, {
    fields: [bankAccount.legalEntityId],
    references: [legalEntity.id],
  }),
  statementEntries: many(bankStatementEntry),
}))

// Bank statement entry relations
export const bankStatementEntryRelations = relations(bankStatementEntry, ({ one, many }) => ({
  bankAccount: one(bankAccount, {
    fields: [bankStatementEntry.bankAccountId],
    references: [bankAccount.id],
  }),
  attachments: many(bankStatementAttachment),
}))

// Bank statement attachment relations
export const bankStatementAttachmentRelations = relations(bankStatementAttachment, ({ one }) => ({
  entry: one(bankStatementEntry, {
    fields: [bankStatementAttachment.bankStatementEntryId],
    references: [bankStatementEntry.id],
  }),
  uploadedBy: one(user, {
    fields: [bankStatementAttachment.uploadedById],
    references: [user.id],
  }),
}))
