import type { ReactNode } from "react"

import { useColorScheme } from "@prive-admin-tanstack/ui/color-scheme"
import { IconDeviceDesktop, IconMoon, IconScissors, IconSun } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { pageTouch } from "@/lib/clickable-row"

export function Appearance({ withLabel = false }: { withLabel?: boolean }) {
  const { colorScheme, setColorScheme } = useColorScheme()
  const next = colorScheme === "light" ? "dark" : colorScheme === "dark" ? "auto" : "light"
  const Icon = colorScheme === "light" ? IconSun : colorScheme === "dark" ? IconMoon : IconDeviceDesktop
  return (
    <Button
      className={withLabel ? "opLogout" : undefined}
      aria-label={(withLabel ? "Theme · " : "Color scheme: ") + colorScheme + ". Switch to " + next}
      onClick={() => setColorScheme(next)}
    >
      <Icon size={16} />
      {withLabel && <span>Theme · {colorScheme}</span>}
    </Button>
  )
}
export function AccessLayout({ children, landing = false }: { children: ReactNode; landing?: boolean }) {
  return (
    <div {...pageTouch} className="desk access">
      <main>
        <header>
          <Link to="/">
            <IconScissors size={20} />
            <b>Privé</b>
          </Link>
          {landing && <Link to="/login">Sign in</Link>}
          <Appearance />
        </header>
        <section className={landing ? "opScreen welcome" : "opScreen accessCard"}>{children}</section>
      </main>
    </div>
  )
}
