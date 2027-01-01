import { Outlet, useRouter, useLocation } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { getActiveAppNavItem } from "@/lib/app-navigation"
import { returnTarget } from "@/lib/return-navigation"

import { NavigationContext } from "../../-components/navigation-context"
import { DirectoryLayout } from "./directory-layout"

export function AuthenticatedLayout({
  badges,
  showDesk,
  isAdmin,
  onSignOut,
  isImpersonating,
  onStopImpersonating,
}: {
  badges: { unassigned: number }
  isAdmin: boolean
  onSignOut: () => void
  showDesk?: boolean
  isImpersonating?: boolean
  onStopImpersonating?: () => void
}) {
  const location = useLocation()
  const path = location.pathname
  const { history } = useRouter()
  const title = getActiveAppNavItem(path)?.label ?? (path.startsWith("/salons") ? "Salons" : "Profile")
  return (
    <NavigationContext.Provider
      value={{
        unassigned: badges.unassigned,
        onSignOut,
        path,
        returnTo: returnTarget(history, location),
        entityReturn: returnTarget(history, location, true),
      }}
    >
      {isImpersonating && (
        <div className="opNotice" role="status">
          Impersonation active <Button onClick={onStopImpersonating}>Stop impersonating</Button>
        </div>
      )}
      {showDesk ? (
        <Outlet />
      ) : (
        <DirectoryLayout isAdmin={isAdmin} title={title}>
          <Outlet />
        </DirectoryLayout>
      )}
    </NavigationContext.Provider>
  )
}
