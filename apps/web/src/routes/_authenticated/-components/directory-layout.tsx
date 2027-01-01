import type { ReactNode } from "react"

import { Outlet } from "@tanstack/react-router"

import { DeskNavigation } from "../../-components/preview-controls"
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
      <main aria-label={title}>
        <section className="directory">{children ?? <Outlet />}</section>
      </main>
    </div>
  )
}
