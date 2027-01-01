import { createContext } from "react"

import type { returnTarget } from "@/lib/return-navigation"
export const NavigationContext = createContext<{
  returnTo?: ReturnType<typeof returnTarget>
  entityReturn?: ReturnType<typeof returnTarget>
  path: string
  unassigned: number
  onSignOut?: () => void
}>({
  path: "",
  unassigned: 0,
})
