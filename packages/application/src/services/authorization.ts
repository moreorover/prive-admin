import { listPermissionsForUser, listRoleGroups, type Db } from "@prive-admin-tanstack/db"

export const permissions = [
  "appointments.read",
  "appointments.create",
  "appointments.update",
  "appointments.delete",
  "customers.read",
  "customers.create",
  "customers.update",
  "customers.delete",
  "notes.read",
  "notes.create",
  "notes.update",
  "notes.delete",
  "finance.read",
  "finance.create",
  "finance.update",
  "finance.delete",
  "banking.read",
  "banking.create",
  "banking.update",
  "banking.delete",
  "documents.read",
  "documents.create",
  "documents.delete",
  "users.manage",
  "orders.read",
  "orders.create",
  "orders.update",
  "orders.delete",
  "sales.read",
  "sales.create",
  "sales.update",
  "sales.delete",
  "entities.read",
  "entities.create",
  "entities.update",
  "entities.delete",
] as const

export type Permission = (typeof permissions)[number]

export const permissionDefinitions = permissions.map((permission) => {
  const [resource, action] = permission.split(".")
  return { permission, resource, action }
})

export const applicationRoles = ["user", "receptionist", "finance", "manager", "admin"] as const
export type ApplicationRole = (typeof applicationRoles)[number]

const rolePermissions: Record<ApplicationRole, readonly Permission[]> = {
  user: ["appointments.read", "customers.read", "notes.read"],
  receptionist: [
    "appointments.read",
    "appointments.create",
    "appointments.update",
    "customers.read",
    "customers.create",
    "customers.update",
    "notes.read",
    "notes.create",
    "notes.update",
  ],
  finance: [
    "appointments.read",
    "customers.read",
    "notes.read",
    "finance.read",
    "finance.create",
    "finance.update",
    "banking.read",
    "banking.create",
    "banking.update",
  ],
  manager: [
    "appointments.read",
    "appointments.create",
    "appointments.update",
    "customers.read",
    "customers.create",
    "customers.update",
    "notes.read",
    "notes.create",
    "notes.update",
    "finance.read",
    "banking.read",
    "documents.read",
    "orders.read",
    "orders.create",
    "orders.update",
    "sales.read",
    "sales.create",
    "sales.update",
    "entities.read",
    "entities.update",
  ],
  admin: permissions,
}

function normalizeRoles(role: string | null | undefined) {
  return (role ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value): value is ApplicationRole => applicationRoles.includes(value as ApplicationRole))
}

export function hasPermission(role: string | null | undefined, permission: Permission) {
  return normalizeRoles(role).some((value) => rolePermissions[value].includes(permission))
}

export function permissionsForRole(role: string | null | undefined) {
  return [...new Set(normalizeRoles(role).flatMap((value) => rolePermissions[value]))]
}

export async function permissionsForUser(database: Db | undefined, userId: string, role: string | null | undefined) {
  if (hasPermission(role, "users.manage")) return [...permissions]
  if (normalizeRoles(role).length === 0) return []
  let assigned: string[]
  try {
    assigned = await listPermissionsForUser(database, userId)
  } catch {
    // Authorization must fail closed when the database-backed policy cannot be read.
    return []
  }
  return assigned.filter((permission): permission is Permission => permissions.includes(permission as Permission))
}

export async function hasUserPermission(
  database: Db | undefined,
  input: { userId: string; role: string | null | undefined; permission: Permission },
) {
  const effective = await permissionsForUser(database, input.userId, input.role)
  return effective.includes(input.permission)
}

export async function listApplicationRoleGroups(database?: Db) {
  return listRoleGroups(database)
}

export function isApplicationRole(role: string): role is ApplicationRole {
  return applicationRoles.includes(role as ApplicationRole)
}
