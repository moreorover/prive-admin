import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core"

import { user } from "./auth"
import { createdAt, updatedAt } from "./columns"

export const roleGroup = sqliteTable(
  "role_groups",
  {
    id: text("id").primaryKey(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    isSystem: integer("is_system", { mode: "boolean" }).default(false).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("role_groups_key_unique").on(table.key)],
)

export const roleGroupPermission = sqliteTable(
  "role_group_permissions",
  {
    roleGroupId: text("role_group_id")
      .notNull()
      .references(() => roleGroup.id, { onDelete: "cascade" }),
    permission: text("permission").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.roleGroupId, table.permission] }),
    index("role_group_permissions_permission_idx").on(table.permission),
  ],
)

export const userRoleGroup = sqliteTable(
  "user_role_groups",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    roleGroupId: text("role_group_id")
      .notNull()
      .references(() => roleGroup.id, { onDelete: "cascade" }),
    assignedById: text("assigned_by_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.roleGroupId] }),
    index("user_role_groups_role_idx").on(table.roleGroupId),
  ],
)
