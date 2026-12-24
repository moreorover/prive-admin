import {
  IconBuildingBank,
  IconCalendar,
  IconCalendarEvent,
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
}

export type AppNavGroup = {
  label: "Workspace" | "Manage" | "Account"
  items: AppNavItem[]
}

export const appNavGroups: AppNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: IconLayoutDashboard },
      { to: "/documents", label: "Documents", icon: IconFileDescription, badgeKey: "unassigned" },
      { to: "/customers", label: "Customers", icon: IconUsers },
      { to: "/appointments", label: "Appointments", icon: IconCalendarEvent },
      { to: "/calendar", label: "Calendar", icon: IconCalendar },
      { to: "/hair-orders", label: "Hair orders", shortLabel: "Orders", icon: IconScissors },
      { to: "/hair-sales", label: "Hair sales", shortLabel: "Sales", icon: IconReceipt },
      { to: "/cash", label: "Cash", icon: IconCash },
      {
        to: "/appointment-finance",
        label: "Appointment finance",
        shortLabel: "Finance",
        icon: IconCash,
        adminOnly: true,
      },
      { to: "/bank-transactions", label: "Bank transactions", icon: IconBuildingBank },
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
      },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/settings", label: "Settings", icon: IconSettings },
      { to: "/admin/users", label: "User administration", shortLabel: "Users", icon: IconShieldLock, adminOnly: true },
    ],
  },
]

export const flatAppNavItems = appNavGroups.flatMap((group) => group.items)

export function getActiveAppNavItem(pathname: string) {
  return flatAppNavItems.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
}

export function getVisibleAppNavGroups(isAdmin: boolean) {
  return appNavGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => !item.adminOnly || isAdmin) }))
    .filter((group) => group.items.length > 0)
}
