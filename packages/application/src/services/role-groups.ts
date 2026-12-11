import {
  assignRoleGroup as assignRoleGroupRecord,
  createRoleGroup as createRoleGroupRecord,
  listRoleGroups,
  listUserRoleGroups,
  unassignRoleGroup as unassignRoleGroupRecord,
  updateRoleGroup as updateRoleGroupRecord,
} from "@prive-admin-tanstack/db"

import { permissions, permissionDefinitions } from "./authorization"

export { permissionDefinitions, permissions }

export function getRoleGroups() {
  return listRoleGroups()
}

export function getUserRoleGroups(userId: string) {
  return listUserRoleGroups(undefined, userId)
}

export function createRoleGroup(input: {
  key: string
  name: string
  description?: string | null
  permissions: string[]
}) {
  return createRoleGroupRecord(undefined, { ...input, id: crypto.randomUUID(), isSystem: false }).then((result) => {
    if (!result) throw new Error("Role group was not created")
    return result
  })
}

export function updateRoleGroup(input: {
  id: string
  name: string
  description?: string | null
  permissions: string[]
}) {
  return updateRoleGroupRecord(undefined, input).then((result) => {
    if (!result) throw new Error("Role group was not found")
    return result
  })
}

export function assignRoleGroup(input: { userId: string; roleGroupId: string; assignedById: string }) {
  return assignRoleGroupRecord(undefined, input.userId, input.roleGroupId, input.assignedById)
}

export function unassignRoleGroup(input: { userId: string; roleGroupId: string }) {
  return unassignRoleGroupRecord(undefined, input.userId, input.roleGroupId)
}
