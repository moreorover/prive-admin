import { Outlet, useRouter } from "@tanstack/react-router"
import { lazy, useEffect } from "react"

import { LocaleProvider } from "@/lib/locale-context"
import { installReturnHighlight } from "@/lib/return-highlight"
import { usePageScrollRestoration } from "@/lib/use-scroll-restoration"

const TanStackRouterDevtools =
  process.env.NODE_ENV === "production"
    ? () => null
    : lazy(() =>
        import("@tanstack/react-router-devtools").then((mod) => ({
          default: mod.TanStackRouterDevtools,
        })),
      )

export function RootComponent() {
  usePageScrollRestoration()
  const router = useRouter()
  useEffect(() => installReturnHighlight(router), [router])
  const locale = navigator.language || "en-US"
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"

  useEffect(() => {
    document.cookie = `tz=${timeZone};path=/;max-age=31536000`
  }, [timeZone])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return (
    <>
      <LocaleProvider value={{ locale, timeZone }}>
        <Outlet />
      </LocaleProvider>
      <TanStackRouterDevtools
        position="bottom-right"
        toggleButtonProps={{ style: { position: "static", margin: "8px 8px 8px auto" } }}
      />
    </>
  )
}
