import { hasPermissionForRole, type Permission } from "./permissions"

export type { Permission } from "./permissions"

function roleFromUser(user: unknown) {
  return typeof user === "object" && user !== null && "role" in user && typeof user.role === "string"
    ? user.role
    : undefined
}

export function canUsePermission(user: unknown, permission: Permission) {
  return hasPermissionForRole(roleFromUser(user), permission)
}
