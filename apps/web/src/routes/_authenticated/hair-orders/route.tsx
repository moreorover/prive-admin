import { createFileRoute } from "@tanstack/react-router"

import { HairOrdersLayout } from "./-components/route-page"

export const Route = createFileRoute("/_authenticated/hair-orders")({
  component: RouteComponent,
})

function RouteComponent() {
  const { isAdmin } = Route.useRouteContext()
  return <HairOrdersLayout isAdmin={isAdmin} />
}
