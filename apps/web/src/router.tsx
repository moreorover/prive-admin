import { createBrowserHistory, createRouter as createTanStackRouter } from "@tanstack/react-router"

import Loader from "./components/loader"
import { NotFoundPage, PageFailure } from "./components/router-fallbacks"
import { withReturnNavigation } from "./lib/return-navigation"
import { routeTree } from "./routeTree.gen"
import { queryClient, trpc } from "./utils/trpc"

export const router = createTanStackRouter({
  routeTree,
  history: withReturnNavigation(createBrowserHistory()),
  scrollRestoration: true,
  scrollRestorationBehavior: "instant",
  defaultPreload: "intent",
  defaultPreloadStaleTime: 30_000,
  context: { queryClient, trpc },
  defaultPendingComponent: () => <Loader />,
  defaultErrorComponent: PageFailure,
  defaultNotFoundComponent: NotFoundPage,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
