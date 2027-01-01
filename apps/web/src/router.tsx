import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import {
  useRouter,
  type ErrorComponentProps,
  createBrowserHistory,
  createRouter as createTanStackRouter,
} from "@tanstack/react-router"

import Loader from "./components/loader"
import { LoadError } from "./components/page-state"
import { NotFoundPage } from "./components/router-fallbacks"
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

function PageFailure({ reset }: ErrorComponentProps) {
  const router = useRouter()
  const boundary = useQueryErrorResetBoundary()
  return (
    <section className="pageFailure">
      <LoadError
        onRetry={() => {
          boundary.reset()
          void router.invalidate().then(reset)
        }}
      >
        Could not load this page.
      </LoadError>
      <a href="/dashboard">Back to dashboard</a>
    </section>
  )
}
