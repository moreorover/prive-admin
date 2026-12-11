import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

import { BreadcrumbItem } from "@/components/breadcrumbs"

import { hasRoutePermission } from "../-data/permissions"
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: ({ context }) => {
    if (!hasRoutePermission(context, "users.manage")) throw redirect({ to: "/customers" })
  },
  component: () => (
    <>
      <BreadcrumbItem label="User administration" to="/admin/users" order={10} />
      <Outlet />
    </>
  ),
})
