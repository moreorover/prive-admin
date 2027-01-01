import type { HistoryLocation, RouterHistory } from "@tanstack/react-router"

import { getActiveAppNavItem } from "./app-navigation"

type Destination = { href: string; label: string; index: number }

declare module "@tanstack/react-router" {
  interface HistoryState {
    returnTo?: Destination
    entityReturn?: Destination
  }
}

const detailLabels: Record<string, string> = {
  customers: "Customer",
  appointments: "Appointment",
  "hair-orders": "Hair order",
  "hair-sales": "Hair sale",
  documents: "Document",
  salons: "Salon",
  "legal-entities": "Legal entity",
}

function page(pathname: string) {
  const [, resource, id, section, account] = pathname.split("/")
  if (!resource || !id || !Object.hasOwn(detailLabels, resource)) return
  if (resource === "legal-entities" && section === "bank-accounts" && account)
    return { key: pathname, label: "Bank account", account: true }
  const label =
    resource === "legal-entities" && section === "bank-accounts"
      ? "All bank accounts"
      : resource === "legal-entities" && section === "salons"
        ? "Workspace salons"
        : detailLabels[resource]
  return { key: `/${resource}/${id}`, label }
}

export function routeFeedback(pathname: string) {
  const path = pathname.replace(/\/$/, "")
  const item = getActiveAppNavItem(path)
  const detail = page(path)
  const label = detail?.label ?? item?.label ?? (path === "/profile" ? "Profile" : undefined)
  const resource = path === "/cash" ? "cash transactions" : (label?.toLowerCase() ?? "this page")
  if (detail && item) {
    const record = detail.account || (detail.label && Object.values(detailLabels).includes(detail.label))
    return {
      resource: record ? resource + " details" : resource,
      href: item.to,
      action: "Back to " + item.label.toLowerCase(),
    }
  }
  return path === "/dashboard"
    ? { resource, href: "/calendar", action: "Go to calendar" }
    : { resource, href: "/dashboard", action: "Back to dashboard" }
}

function destination(location: HistoryLocation): Destination | undefined {
  const label = page(location.pathname)?.label ?? getActiveAppNavItem(location.pathname)?.label
  if (label) return { href: location.href, label, index: location.state.__TSR_index }
}

// Keep the original entry across tabs and filters. Browser back/forward restores each entry's own origin.
export function withReturnNavigation(history: RouterHistory) {
  for (const action of ["push", "replace"] as const) {
    const commit = history[action]
    history[action] = (href, state, options) => {
      const current = history.location
      const next = page(href.split(/[?#]/, 1)[0]!)
      if (!next) return commit(href, state, options)
      const previous = page(current.pathname)
      const same = previous?.key === next.key
      const returnTo =
        same || action === "replace"
          ? current.state.returnTo
          : previous?.account && previous.key.startsWith(next.key + "/")
            ? current.state.entityReturn
            : destination(current)
      const entityReturn = next.account
        ? previous?.account
          ? current.state.entityReturn
          : current.state.returnTo
        : undefined
      commit(href, { ...state, returnTo, entityReturn }, options)
    }
  }
  return history
}

export function returnTarget(
  history: RouterHistory,
  location: Pick<HistoryLocation, "state" | "pathname">,
  entity = false,
) {
  const { state, pathname } = location
  const target = entity && page(pathname)?.account ? state.entityReturn : state.returnTo
  if (!target || target.index >= state.__TSR_index || !/^\/[A-Za-z]/.test(target.href)) return
  return { href: target.href, label: target.label, go: () => history.go(target.index - state.__TSR_index) }
}
