import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"
import { z } from "zod/mini"

import type { SignInValues } from "@/components/sign-in-form"

import { authClient } from "@/lib/auth-client"
import { readRouteSession } from "@/lib/route-session"

import { LoginPage } from "./-components/login-page"

export const Route = createFileRoute("/login")({
  component: RouteComponent,
  validateSearch: z.object({
    redirect: z.optional(z.string()),
  }),
  beforeLoad: async () => {
    const session = await readRouteSession()
    if (session.error) {
      throw new Error(session.error.message || "Failed to load session")
    }
    if (session.data) {
      throw redirect({ to: "/customers" })
    }
  },
})

function RouteComponent() {
  const { redirect: requested } = Route.useSearch()
  const redirectTo =
    requested?.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : undefined
  const navigate = Route.useNavigate()
  const { isPending } = authClient.useSession()
  const [error, setError] = useState<string>()
  const [submitting, setSubmitting] = useState(false)
  const [passkeySubmitting, setPasskeySubmitting] = useState(false)

  const handleSubmit = (values: SignInValues) => {
    setError(undefined)
    setSubmitting(true)
    void authClient.signIn
      .email(
        { email: values.email, password: values.password, rememberMe: values.rememberMe },
        {
          onSuccess: ({ data }) => {
            // The two-factor plugin handles the challenge before a session exists.
            if (data.twoFactorRedirect) return
            navigate({ to: redirectTo ?? "/customers" })
            notifications.show({ color: "green", message: "Sign in successful" })
          },
          onError: (error) => {
            setError(error.error.message || error.error.statusText || "Sign-in failed. Please try again.")
          },
        },
      )
      .catch(() => setError("Sign-in failed. Please try again."))
      .finally(() => setSubmitting(false))
  }

  const handlePasskeySignIn = () => {
    setError(undefined)
    setPasskeySubmitting(true)
    void authClient.signIn
      .passkey({
        fetchOptions: {
          onSuccess: () => {
            navigate({ to: redirectTo ?? "/customers" })
            notifications.show({ color: "green", message: "Sign in successful" })
          },
          onError: (error) => {
            setError(error.error.message || error.error.statusText || "Sign-in failed. Please try again.")
          },
        },
      })
      .catch(() => setError("Sign-in failed. Please try again."))
      .finally(() => setPasskeySubmitting(false))
  }

  return (
    <LoginPage
      error={error}
      loading={isPending}
      submitting={submitting}
      passkeySubmitting={passkeySubmitting}
      handleSubmit={handleSubmit}
      handlePasskeySignIn={handlePasskeySignIn}
    />
  )
}
