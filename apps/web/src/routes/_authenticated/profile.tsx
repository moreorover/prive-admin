import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import { authClient } from "@/lib/auth-client"
import { type Currency } from "@/lib/currency"
import { trpc } from "@/utils/trpc"

import { ProfilePage } from "./-components/profile-page"
import {
  listPasskeys,
  passkeysQueryKey,
  sessionsQueryKey,
  useAddPasskeyAction,
  useEnableTwoFactorAction,
  useRevokePasskeyAction,
  useRevokeSessionAction,
  useUpdateUserProfileAction,
} from "./profile/-actions/profile-actions"

export const Route = createFileRoute("/_authenticated/profile")({
  component: RouteComponent,
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData({
        queryKey: sessionsQueryKey,
        queryFn: () => authClient.listSessions(),
      }),
      context.queryClient.ensureQueryData({ queryKey: passkeysQueryKey, queryFn: listPasskeys }),
      context.queryClient.ensureQueryData(trpc.userSettings.get.queryOptions()),
    ])
  },
})

function RouteComponent() {
  const { data: current, isPending } = authClient.useSession()
  const [terminatingId, setTerminatingId] = useState<string | undefined>()
  const sessionsResult = useQuery({
    queryKey: sessionsQueryKey,
    queryFn: () => authClient.listSessions(),
  }).data
  const passkeys = useQuery({ queryKey: passkeysQueryKey, queryFn: listPasskeys }).data
  const userSettingsQueryOptions = trpc.userSettings.get.queryOptions()
  const settings = useQuery(userSettingsQueryOptions).data
  const initialCurrency: Currency = settings?.preferredCurrency === "GBP" ? "GBP" : "EUR"
  const revokeSession = useRevokeSessionAction({ onRevoked: () => setTerminatingId(undefined) })
  const updateProfile = useUpdateUserProfileAction({
    initialName: current?.user.name ?? "",
    initialCurrency,
  })
  const addPasskey = useAddPasskeyAction({ username: current?.user.email })
  const revokePasskey = useRevokePasskeyAction()
  const { queryClient } = Route.useRouteContext()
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
          .catch((e) => {
            notifications.show({ color: "red", message: (e as Error).message })
          })
          .finally(() => setPasswordPending(false))
      }}
      current={current}
      isPending={isPending}
      sessions={sessionsResult?.data ?? []}
      passkeys={passkeys ?? []}
      preferredCurrency={settings?.preferredCurrency ?? "EUR"}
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
