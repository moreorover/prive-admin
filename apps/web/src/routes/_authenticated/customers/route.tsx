import { createFileRoute } from "@tanstack/react-router"

import { CustomersLayout } from "./-components/route-page"

export const Route = createFileRoute("/_authenticated/customers")({
  component: RouteComponent,
})

function RouteComponent() {
  const { isAdmin } = Route.useRouteContext()
  return <CustomersLayout isAdmin={isAdmin} />
}
