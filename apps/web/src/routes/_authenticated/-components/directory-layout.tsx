import type { ReactNode } from "react"

import { IconScissors } from "@tabler/icons-react"
import { Outlet } from "@tanstack/react-router"

import { DeskNavigation } from "../../-components/preview-controls"
import "../../-components/ui-sdk-preview-page.css"
import "../../-components/preview-controls.css"
import "../appointments/-components/appointment-detail.css"
import "../customers/-components/customers.css"

export function DirectoryLayout({
  isAdmin,
  title,
  children,
}: {
  isAdmin: boolean
  title: string
  children?: ReactNode
}) {
  return (
    <div className="desk">
      <DeskNavigation isAdmin={isAdmin} />
      <main>
        <header>
          <IconScissors size={21} />
          <b>Privé</b>
          <span>{title}</span>
          <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
        </header>
        <section className="directory">{children ?? <Outlet />}</section>
      </main>
    </div>
  )
}
