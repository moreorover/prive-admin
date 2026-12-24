"use client"
import {
  IconLogout,
  IconMenu2,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconX,
  IconUserCircle,
} from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Drawer, DrawerBackdrop, DrawerContent, DrawerTitle, DrawerClose } from "@ui-sdk/react/drawer"
import { useContext, useRef, useState, useSyncExternalStore } from "react"

import { getVisibleAppNavGroups } from "@/lib/app-navigation"

import { Appearance } from "./access-layout"
import { NavigationContext } from "./navigation-context"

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
  const trigger = useRef<HTMLButtonElement>(null)
  // Mount the sheet on first use and keep it through its exit transitions.
  const [drawerOpen, setDrawerOpen] = useState<boolean | null>(null)
  const [collapsed, setCollapsed] = useState(() => sessionStorage.getItem("desk-compact") === "yes")
  const account = useContext(NavigationContext)
  const groups = getVisibleAppNavGroups(isAdmin)
  const links = (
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
                    onClick={() => {
                      if (small) setDrawerOpen(false)
                    }}
                    aria-label={name}
                    aria-current={account.path === to || account.path.startsWith(to + "/") ? "page" : undefined}
                  />
                }
                key={to}
                aria-label={name}
                title={label}
              >
                <Icon size={18} stroke={1.7} />
                <span>{name}</span>
              </Button>
            )
          })}
        </div>
      ))}
      {account.onSignOut && <Appearance withLabel />}
      {account.onSignOut && (
        <Button className="opLogout" aria-label="Sign out" title="Sign out" onClick={account.onSignOut}>
          <IconLogout size={18} />
          <span>Sign out</span>
        </Button>
      )}
    </nav>
  )
  if (small)
    return (
      <>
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
        {drawerOpen !== null && (
          <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} side="left" preventEdgeSwipe>
            <DrawerBackdrop className="navShade" />
            <DrawerContent className="rail" finalFocus={() => trigger.current}>
              <div className="railTop">
                <DrawerTitle>Navigation</DrawerTitle>
                <DrawerClose aria-label="Close navigation">
                  <IconX size={18} />
                </DrawerClose>
              </div>
              {links}
            </DrawerContent>
          </Drawer>
        )}
      </>
    )
  return (
    <aside className="rail" data-compact={collapsed}>
      <div className="railTop">
        <b>Navigation</b>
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
      {links}
    </aside>
  )
}
