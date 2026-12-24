import { createFileRoute } from "@tanstack/react-router"

import { HairSalesLayout } from "./-components/route-page"

export const Route = createFileRoute("/_authenticated/hair-sales")({
  component: RouteComponent,
})

function RouteComponent() {
  const { isAdmin } = Route.useRouteContext()
  return <HairSalesLayout isAdmin={isAdmin} />
}
