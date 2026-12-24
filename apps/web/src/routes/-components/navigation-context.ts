import { createContext } from "react"
export const NavigationContext = createContext<{ path: string; unassigned: number; onSignOut?: () => void }>({
  path: "",
  unassigned: 0,
})
