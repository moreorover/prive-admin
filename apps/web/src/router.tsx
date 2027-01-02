import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import {
  useRouter,
  useLocation,
  type ErrorComponentProps,
  createBrowserHistory,
  createRouter as createTanStackRouter,
} from "@tanstack/react-router"

import Loader from "./components/loader"
import { LoadError } from "./components/page-state"
import { NotFoundPage } from "./components/router-fallbacks"
import { routeFeedback, withReturnNavigation } from "./lib/return-navigation"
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
  defaultPendingComponent: PagePending,
  defaultErrorComponent: PageFailure,
  defaultNotFoundComponent: NotFoundPage,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

function PagePending() {
  const { resource } = routeFeedback(useLocation({ select: (location) => location.pathname }))
  return <Loader label={`Loading ${resource}…`} />
}

function PageFailure({ reset }: ErrorComponentProps) {
  const router = useRouter()
  const { resource, href, action } = routeFeedback(useLocation({ select: (location) => location.pathname }))
  const boundary = useQueryErrorResetBoundary()
  return (
    <div className="pageFailure">
      <LoadError
        onRetry={() => {
          boundary.reset()
          return router.invalidate().then(reset)
        }}
      >
        Could not load {resource}.
      </LoadError>
      <a href={href}>{action}</a>
    </div>
  )
}
