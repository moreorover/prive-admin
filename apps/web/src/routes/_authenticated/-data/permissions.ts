import type { Permission } from "@prive-admin-tanstack/api/authorization"

export function hasRoutePermission(context: { permissions?: readonly Permission[] }, permission: Permission) {
  return context.permissions?.includes(permission) ?? false
}
