import { hasUserPermission } from "@prive-admin-tanstack/application/services/authorization"

import type { Permission } from "./permissions"

export async function canUsePermissionAsync(user: unknown, permission: Permission) {
  const record = user as { id?: string; role?: string | null }
  if (!record.id) return false
  return hasUserPermission(undefined, { userId: record.id, role: record.role, permission })
}
