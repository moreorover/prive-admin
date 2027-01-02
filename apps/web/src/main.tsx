import { UIProvider } from "@prive-admin-tanstack/ui/provider"
import { QueryClientProvider } from "@tanstack/react-query"
import { RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import ReactDOM from "react-dom/client"

import { router } from "./router"
import { queryClient, trpc } from "./utils/trpc"

Object.assign(window, { getPriveAgent: async () => (await import("./ui-sdk-agent")).agent })

const rootElement = document.getElementById("app")

if (!rootElement) {
  throw new Error("Root element #app not found")
}

// Fetch only the initial route's code in parallel with session validation.
// The router still owns data loading, redirects and import error handling.
const [initialRoutes] = router.getMatchedRoutes(router.state.location.pathname)
for (const route of initialRoutes) {
  void router.loadRouteChunk(route)?.catch(() => undefined)
}

ReactDOM.createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <UIProvider>
        <RouterProvider router={router} context={{ queryClient, trpc }} />
      </UIProvider>
    </QueryClientProvider>
  </StrictMode>,
)
