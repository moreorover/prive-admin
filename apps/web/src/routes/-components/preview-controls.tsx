"use client"
import {
  IconLogout,
  IconScissors,
  IconMenu2,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconUserCircle,
} from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { lazy, Suspense, useContext, useRef, useState, useSyncExternalStore } from "react"

import { getActiveAppNavItem, getVisibleAppNavGroups } from "@/lib/app-navigation"

import { Appearance } from "./access-layout"
import { NavigationContext } from "./navigation-context"

const NavigationDrawer = lazy(() => import("./navigation-drawer"))

const mobile = "(max-width: 900px)"
function subscribe(listener: () => void) {
  const media = window.matchMedia(mobile)
  media.addEventListener("change", listener)
  return () => media.removeEventListener("change", listener)
}

export function DeskNavigation({ isAdmin }: { isAdmin: boolean }) {
  const small = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(mobile).matches,
    () => false,
  )
  const [collapsed, setCollapsed] = useState(() => sessionStorage.getItem("desk-compact") === "yes")
  if (small) return <MobileNavigation isAdmin={isAdmin} />
  return (
    <aside className="rail" data-scroll-restoration-id="desk-navigation" data-compact={collapsed}>
      <div className="railTop">
        <b>
          <IconScissors size={21} stroke={1.8} />
          Privé
        </b>
        <Button
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          onClick={() => {
            sessionStorage.setItem("desk-compact", collapsed ? "no" : "yes")
            setCollapsed(!collapsed)
          }}
        >
          {collapsed ? <IconLayoutSidebarLeftExpand size={19} /> : <IconLayoutSidebarLeftCollapse size={19} />}
        </Button>
      </div>
      <NavigationLinks isAdmin={isAdmin} />
    </aside>
  )
}

function MobileNavigation({ isAdmin }: { isAdmin: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null)
  // Mount the sheet on first use and keep it through its exit transitions.
  const [drawerOpen, setDrawerOpen] = useState<boolean | null>(null)
  return (
    <>
      <div className="mobileBar">
        <Button
          ref={trigger}
          className="mobileMenu"
          aria-label="Open navigation"
          aria-haspopup="dialog"
          aria-expanded={drawerOpen === true}
          onClick={() => setDrawerOpen(true)}
        >
          <IconMenu2 size={20} />
        </Button>
        <b>Privé</b>
        <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
      </div>
      {drawerOpen !== null && (
        <Suspense
          fallback={
            <span className="navLoading" role="status">
              Loading navigation…
            </span>
          }
        >
          <NavigationDrawer open={drawerOpen} onOpenChange={setDrawerOpen} trigger={trigger}>
            <NavigationLinks isAdmin={isAdmin} onNavigate={() => setDrawerOpen(false)} />
          </NavigationDrawer>
        </Suspense>
      )}
    </>
  )
}
function NavigationLinks({ isAdmin, onNavigate }: { isAdmin: boolean; onNavigate?: () => void }) {
  const account = useContext(NavigationContext)
  const groups = getVisibleAppNavGroups(isAdmin)
  const active = getActiveAppNavItem(account.path)?.to ?? account.path
  return (
    <nav aria-label="Application">
      {groups.map((group) => (
        <div key={group.label}>
          <strong>{group.label}</strong>
          {[
            ...group.items,
            ...(group.label === "Account" ? [{ label: "Profile", to: "/profile", icon: IconUserCircle }] : []),
          ].map(({ label, to, icon: Icon }) => {
            const name = to === "/documents" && account.unassigned > 0 ? label + " (" + account.unassigned + ")" : label
            return (
              <Button
                render={
                  <Link
                    to={to}
                    onClick={onNavigate}
                    aria-label={name}
                    aria-current={active === to ? "page" : undefined}
                  />
                }
                key={to}
                aria-label={name}
                title={label}
              >
                <Icon size={18} stroke={1.7} />
                <span>{label}</span>
                {name !== label && <small className="navCount">({account.unassigned})</small>}
              </Button>
            )
          })}
        </div>
      ))}
      <div className="railUtilities">
        {account.onSignOut && <Appearance withLabel />}
        {account.onSignOut && (
          <Button className="opLogout" aria-label="Sign out" title="Sign out" onClick={account.onSignOut}>
            <IconLogout size={18} />
            <span>Sign out</span>
          </Button>
        )}
        <small className="railZone">{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
      </div>
    </nav>
  )
}
