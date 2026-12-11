import type { Permission } from "@prive-admin-tanstack/api/authorization"

import { canUsePermission } from "@prive-admin-tanstack/api/authorization"
import {
  IconBuildingBank,
  IconCalendar,
  IconCash,
  IconFileDescription,
  IconLayoutDashboard,
  IconReceipt,
  IconScissors,
  IconSettings,
  IconShieldLock,
  IconUsers,
} from "@tabler/icons-react"

type AppNavBadgeKey = "unassigned"

export type AppNavItem = {
  to: string
  label: string
  shortLabel?: string
  icon: typeof IconUsers
  badgeKey?: AppNavBadgeKey
  adminOnly?: boolean
  requiredPermission?: Permission
}

export type AppNavGroup = {
  label: "Workspace" | "Manage" | "Account"
  items: AppNavItem[]
}

export const appNavGroups: AppNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: IconLayoutDashboard, requiredPermission: "finance.read" },
      {
        to: "/documents",
        label: "Documents",
        icon: IconFileDescription,
        badgeKey: "unassigned",
        requiredPermission: "documents.read",
      },
      { to: "/customers", label: "Customers", icon: IconUsers, requiredPermission: "customers.read" },
      { to: "/calendar", label: "Calendar", icon: IconCalendar, requiredPermission: "appointments.read" },
      {
        to: "/hair-orders",
        label: "Hair orders",
        shortLabel: "Orders",
        icon: IconScissors,
        requiredPermission: "orders.read",
      },
      {
        to: "/hair-sales",
        label: "Hair sales",
        shortLabel: "Sales",
        icon: IconReceipt,
        requiredPermission: "sales.read",
      },
      { to: "/cash", label: "Cash", icon: IconCash, requiredPermission: "finance.read" },
      {
        to: "/appointment-finance",
        label: "Appointment finance",
        shortLabel: "Finance",
        icon: IconCash,
        requiredPermission: "finance.read",
      },
      {
        to: "/bank-transactions",
        label: "Bank transactions",
        icon: IconBuildingBank,
        requiredPermission: "banking.read",
      },
    ],
  },
  {
    label: "Manage",
    items: [
      {
        to: "/legal-entities",
        label: "Legal entities",
        shortLabel: "Entities",
        icon: IconBuildingBank,
        requiredPermission: "entities.read",
      },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/settings", label: "Settings", icon: IconSettings },
      {
        to: "/admin/users",
        label: "User administration",
        shortLabel: "Users",
        icon: IconShieldLock,
        requiredPermission: "users.manage",
      },
      {
        to: "/admin/roles",
        label: "Role groups",
        shortLabel: "Roles",
        icon: IconShieldLock,
        requiredPermission: "users.manage",
      },
    ],
  },
]

export const flatAppNavItems = appNavGroups.flatMap((group) => group.items)

export function getActiveAppNavItem(pathname: string) {
  return flatAppNavItems.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
}

type NavigationRole = string | boolean | null | undefined
function normalizeNavigationRole(role: NavigationRole) {
  return role === true ? "admin" : role === false || role === null ? "user" : role
}

export function getVisibleAppNavGroups(role: NavigationRole, grantedPermissions?: readonly Permission[]) {
  const normalizedRole = normalizeNavigationRole(role)
  const canAccess = (permission: Permission) =>
    grantedPermissions
      ? grantedPermissions.includes(permission)
      : canUsePermission({ role: normalizedRole }, permission)
  return appNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          (!item.adminOnly || canAccess("users.manage")) &&
          (!item.requiredPermission || canAccess(item.requiredPermission)),
      ),
    }))
    .filter((group) => group.items.length > 0)
}

export function getVisibleAppNavItems(role: NavigationRole, grantedPermissions?: readonly Permission[]) {
  const normalizedRole = normalizeNavigationRole(role)
  const canAccess = (permission: Permission) =>
    grantedPermissions
      ? grantedPermissions.includes(permission)
      : canUsePermission({ role: normalizedRole }, permission)
  return flatAppNavItems.filter(
    (item) =>
      (!item.adminOnly || canAccess("users.manage")) &&
      (!item.requiredPermission || canAccess(item.requiredPermission)),
  )
}
