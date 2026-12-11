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

const rolePermissions: Record<string, readonly Permission[]> = {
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

export function hasPermissionForRole(role: string | null | undefined, permission: Permission) {
  return (role ?? "")
    .split(",")
    .map((value) => value.trim())
    .some((value) => rolePermissions[value]?.includes(permission))
}
