"use client"
import {
  IconLogout,
  IconClock,
  IconMenu2,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconX,
  IconUserCircle,
} from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Drawer, DrawerBackdrop, DrawerContent, DrawerTrigger, DrawerTitle, DrawerClose } from "@ui-sdk/react/drawer"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from "@ui-sdk/react/popover"
import { useContext, useState, useSyncExternalStore } from "react"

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
                  <a
                    href={to}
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
      <Drawer side="left" preventEdgeSwipe>
        <DrawerTrigger className="mobileMenu" aria-label="Open navigation">
          <IconMenu2 size={20} />
        </DrawerTrigger>
        <DrawerBackdrop className="navShade" />
        <DrawerContent className="rail">
          <div className="railTop">
            <DrawerTitle>Navigation</DrawerTitle>
            <DrawerClose aria-label="Close navigation">
              <IconX size={18} />
            </DrawerClose>
          </div>
          {links}
        </DrawerContent>
      </Drawer>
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

const slots = Array.from(
  { length: 48 },
  (_, i) => String(8 + Math.floor(i / 4)).padStart(2, "0") + ":" + String((i % 4) * 15).padStart(2, "0"),
)

export function StartTimePicker({
  value,
  busy,
  onChange,
}: {
  value: string
  busy: Set<string>
  onChange: (time: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="timePicker">
      <Field>
        <FieldLabel>Start time</FieldLabel>
        <Input
          name="start"
          required
          inputMode="numeric"
          placeholder="HH:MM"
          pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
          title="Enter a 24-hour time, for example 1015 or 10:15"
          value={value}
          onValueChange={(text) => onChange(text.replace(/^([0-9]{2})([0-9]{2})$/, "$1:$2"))}
        />
      </Field>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger>
          <IconClock size={16} />
          Pick time
        </PopoverTrigger>
        <PopoverContent className="slots" align="end" sideOffset={5}>
          <PopoverTitle>Start time · 24h</PopoverTitle>
          <p>Crossed-out times are booked.</p>
          <div>
            {slots.map((time) => (
              <Button
                key={time}
                disabled={busy.has(time)}
                aria-pressed={value === time}
                onClick={() => {
                  onChange(time)
                  setOpen(false)
                }}
              >
                {time}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
