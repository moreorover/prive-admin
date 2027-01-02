import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react"

type Scheme = "auto" | "light" | "dark"
const storageKey = "prive-color-scheme"
function normalize(value: string | null): Scheme {
  return value === "light" || value === "dark" ? value : "auto"
}

const AppearanceContext = createContext<{ colorScheme: Scheme; setColorScheme: (next: Scheme) => void }>({
  colorScheme: "auto",
  setColorScheme: () => {},
})
export function useColorScheme() {
  return useContext(AppearanceContext)
}

export function ColorSchemeProvider({ children }: { children: ReactNode }) {
  const [colorScheme, setScheme] = useState<Scheme>(() => {
    try {
      return normalize(localStorage.getItem(storageKey))
    } catch {
      return "auto"
    }
  })
  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const sync = () => {
      document.documentElement.dataset.colorScheme =
        colorScheme === "auto" ? (media.matches ? "dark" : "light") : colorScheme
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setScheme(normalize(event.newValue))
    }
    sync()
    media.addEventListener("change", sync)
    window.addEventListener("storage", onStorage)
    return () => {
      media.removeEventListener("change", sync)
      window.removeEventListener("storage", onStorage)
    }
  }, [colorScheme])
  const appearance = useMemo(
    () => ({
      colorScheme,
      setColorScheme(value: Scheme) {
        setScheme(value)
        try {
          localStorage.setItem(storageKey, value)
        } catch {
          return
        }
      },
    }),
    [colorScheme],
  )
  return <AppearanceContext.Provider value={appearance}>{children}</AppearanceContext.Provider>
}
