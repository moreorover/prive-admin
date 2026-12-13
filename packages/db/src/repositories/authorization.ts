import { and, eq } from "drizzle-orm"

import { db, type Db } from "../index"
import { roleGroup, roleGroupPermission, userRoleGroup } from "../schema/authorization"

export async function listRoleGroups(database: Db = db) {
  const groups = await database.select().from(roleGroup).orderBy(roleGroup.name)
  const permissions = await database.select().from(roleGroupPermission)
  return groups.map((group) => ({
    ...group,
    permissions: permissions.filter((item) => item.roleGroupId === group.id).map((item) => item.permission),
  }))
}

export async function getRoleGroup(database: Db = db, id: string) {
  const [group] = await database.select().from(roleGroup).where(eq(roleGroup.id, id)).limit(1)
  if (!group) return undefined
  const permissions = await database
    .select({ permission: roleGroupPermission.permission })
    .from(roleGroupPermission)
    .where(eq(roleGroupPermission.roleGroupId, id))
  return { ...group, permissions: permissions.map((item) => item.permission) }
}

export async function createRoleGroup(
  database: Db = db,
  input: {
    id: string
    key: string
    name: string
    description?: string | null
    isSystem?: boolean
    permissions: string[]
  },
) {
  const [group] = await database
    .insert(roleGroup)
    .values({ ...input, description: input.description ?? null })
    .returning()
  if (!group) return undefined
  if (input.permissions.length > 0) {
    await database
      .insert(roleGroupPermission)
      .values(input.permissions.map((permission) => ({ roleGroupId: group.id, permission })))
  }
  return getRoleGroup(database, group.id)
}

export async function updateRoleGroup(
  database: Db = db,
  input: { id: string; name: string; description?: string | null; permissions: string[] },
) {
  const [group] = await database
    .update(roleGroup)
    .set({ name: input.name, description: input.description ?? null })
    .where(eq(roleGroup.id, input.id))
    .returning()
  if (!group) return undefined
  await database.delete(roleGroupPermission).where(eq(roleGroupPermission.roleGroupId, input.id))
  if (input.permissions.length > 0) {
    await database
      .insert(roleGroupPermission)
      .values(input.permissions.map((permission) => ({ roleGroupId: input.id, permission })))
  }
  return getRoleGroup(database, input.id)
}

export async function assignRoleGroup(database: Db = db, userId: string, roleGroupId: string, assignedById: string) {
  await database.insert(userRoleGroup).values({ userId, roleGroupId, assignedById }).onConflictDoNothing()
  return listUserRoleGroups(database, userId)
}

export async function unassignRoleGroup(database: Db = db, userId: string, roleGroupId: string) {
  await database
    .delete(userRoleGroup)
    .where(and(eq(userRoleGroup.userId, userId), eq(userRoleGroup.roleGroupId, roleGroupId)))
  return listUserRoleGroups(database, userId)
}

export async function listUserRoleGroups(database: Db = db, userId: string) {
  const rows = await database
    .select({ id: roleGroup.id, key: roleGroup.key, name: roleGroup.name, description: roleGroup.description })
    .from(userRoleGroup)
    .innerJoin(roleGroup, eq(roleGroup.id, userRoleGroup.roleGroupId))
    .where(eq(userRoleGroup.userId, userId))
  return rows
}

export async function listPermissionsForUser(database: Db = db, userId: string) {
  const rows = await database
    .select({ permission: roleGroupPermission.permission })
    .from(userRoleGroup)
    .innerJoin(roleGroupPermission, eq(roleGroupPermission.roleGroupId, userRoleGroup.roleGroupId))
    .where(eq(userRoleGroup.userId, userId))
  return [...new Set(rows.map((row) => row.permission))]
}
