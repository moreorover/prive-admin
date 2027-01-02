import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"

import { authClient } from "@/lib/auth-client"
import { readRouteSession } from "@/lib/route-session"

import { TwoFactorPage } from "./-components/two-factor-page"

export const Route = createFileRoute("/two-factor")({
  component: RouteComponent,
  beforeLoad: async () => {
    const session = await readRouteSession()
    if (session.error) throw new Error(session.error.message || "Failed to load session")
    if (session.data) throw redirect({ to: "/customers" })
  },
})

function RouteComponent() {
  const navigate = Route.useNavigate()
  const [error, setError] = useState<string>()
  const [submitting, setSubmitting] = useState(false)
  const submit = ({ code }: { code: string }) => {
    setError(undefined)
    setSubmitting(true)
    void authClient.twoFactor
      .verifyTotp({ code, trustDevice: false })
      .then((result) => {
        if (result.error) {
          setError(result.error.message || "Verification failed. Please try again.")
          return
        }
        notifications.show({ color: "green", message: "Two-factor verification successful" })
        navigate({ to: "/customers" })
      })
      .catch((error) => {
        setError((error instanceof Error && error.message) || "Verification failed. Please try again.")
      })
      .finally(() => setSubmitting(false))
  }

  return <TwoFactorPage error={error} submitting={submitting} submit={submit} />
}
