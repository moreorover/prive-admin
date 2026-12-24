import type { ReactNode } from "react"

import { ColorSchemeProvider } from "./color-scheme"
import { NotificationRegion } from "./notifications"

export function UIProvider({ children }: { children: ReactNode }) {
  return (
    <ColorSchemeProvider>
      {children}
      <NotificationRegion />
    </ColorSchemeProvider>
  )
}
