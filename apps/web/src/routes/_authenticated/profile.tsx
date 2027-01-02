import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useContext, useState } from "react"

import { authClient } from "@/lib/auth-client"
import { type Currency } from "@/lib/currency"

import { NavigationContext } from "../-components/navigation-context"
import { ProfilePage } from "./-components/profile-page"
import {
  useAddPasskeyAction,
  useEnableTwoFactorAction,
  useRevokePasskeyAction,
  useRevokeSessionAction,
  useUpdateUserProfileAction,
} from "./profile/-actions/profile-actions"
import { profileQueries, sessionsQueryKey, SessionNotFreshError } from "./profile/-data/profile-data"

export const Route = createFileRoute("/_authenticated/profile")({
  component: RouteComponent,
  loader: ({ context }) => {
    const { sessions, passkeys, settings } = profileQueries(context.session.user.id)
    void context.queryClient.prefetchQuery(sessions)
    void context.queryClient.prefetchQuery(passkeys)
    void context.queryClient.prefetchQuery(settings)
  },
})

function sectionStatus(query: { status: "pending" | "error" | "success"; isFetching: boolean }) {
  return query.isFetching && query.status === "error" ? "pending" : query.status
}

function RouteComponent() {
  const { data: current, isPending, refetch } = authClient.useSession()
  const [terminatingId, setTerminatingId] = useState<string | undefined>()
  const { queryClient, session } = Route.useRouteContext()
  const queries = profileQueries(session.user.id)
  const sessions = useQuery(queries.sessions)
  const { onSignOut } = useContext(NavigationContext)
  const passkeys = useQuery(queries.passkeys)
  const settings = useQuery(queries.settings)
  const initialCurrency: Currency = settings.data?.preferredCurrency === "GBP" ? "GBP" : "EUR"
  const revokeSession = useRevokeSessionAction({ onRevoked: () => setTerminatingId(undefined) })
  const updateProfile = useUpdateUserProfileAction({
    initialName: current?.user.name ?? "",
    initialCurrency,
  })
  const addPasskey = useAddPasskeyAction({ username: current?.user.email })
  const revokePasskey = useRevokePasskeyAction()
  const [verifyPending, setVerifyPending] = useState(false)
  const [passwordPending, setPasswordPending] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const twoFactor = useEnableTwoFactorAction()

  return (
    <ProfilePage
      pwOpen={pwOpen}
      setPwOpen={setPwOpen}
      verifyPending={verifyPending}
      passwordPending={passwordPending}
      onVerifyEmail={async () => {
        if (!current || verifyPending) return
        setVerifyPending(true)
        await authClient
          .sendVerificationEmail({ email: current.user.email })
          .then((result) => {
            if (result.error) throw new Error(result.error.message || "Unable to send verification")
            notifications.show({ color: "green", message: "Verification email sent" })
          })
          .catch((e) => {
            notifications.show({ color: "red", message: (e as Error).message })
          })
          .finally(() => setVerifyPending(false))
      }}
      onPassword={async (values) => {
        if (passwordPending) return
        setPasswordPending(true)
        await authClient
          .changePassword({
            newPassword: values.password,
            currentPassword: values.currentPassword,
            revokeOtherSessions: values.signOut,
          })
          .then((result) => {
            if (result.error) throw new Error(result.error.message || "Unable to change password")
            notifications.show({ color: "green", message: "Password changed" })
            setPwOpen(false)
            return queryClient.invalidateQueries({ queryKey: sessionsQueryKey })
          })
          .finally(() => setPasswordPending(false))
      }}
      onRetryProfile={() => void refetch()}
      onRetrySection={(section) => void { currency: settings, sessions, passkeys }[section].refetch()}
      current={current}
      isPending={isPending}
      sessions={sessions.data ?? []}
      sessionsStatus={sessions.error instanceof SessionNotFreshError ? "sign-in" : sectionStatus(sessions)}
      onSignOut={onSignOut}
      passkeys={passkeys.data ?? []}
      passkeysStatus={sectionStatus(passkeys)}
      settingsStatus={sectionStatus(settings)}
      preferredCurrency={settings.data?.preferredCurrency ?? "EUR"}
      terminatingId={terminatingId}
      revokePending={revokeSession.isPending}
      updateProfilePending={updateProfile.submitting}
      onTerminatingIdChange={setTerminatingId}
      onRevokeSession={(token) => revokeSession.mutateAsync(token)}
      onUpdateProfile={(values) => updateProfile.updateUserProfile(values)}
      passkeyPending={addPasskey.submitting}
      onAddPasskey={addPasskey.addPasskey}
      revokingPasskeyId={revokePasskey.isPending ? revokePasskey.variables : undefined}
      onRevokePasskey={(id) => revokePasskey.mutateAsync(id)}
      twoFactorEnabled={Boolean(current?.user.twoFactorEnabled || twoFactor.enabled)}
      twoFactorPending={twoFactor.submitting}
      twoFactorSetup={twoFactor.setup}
      onEnableTwoFactor={twoFactor.enableTwoFactor}
      onVerifyTwoFactor={twoFactor.verifyTwoFactor}
      onCloseTwoFactorSetup={twoFactor.clearSetup}
    />
  )
}
