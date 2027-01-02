import { IconDeviceLaptop, IconDeviceMobile } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Suspense, useState } from "react"

import type { Currency } from "@/lib/currency"

import Loader from "@/components/loader"
import { EmptyState, LoadError } from "@/components/page-state"
import { useFormRequest } from "@/lib/use-form-request"
import { HeadingBar, Panel } from "@/routes/-components/console-layout"

import type { PasswordChange } from "./change-password-modal"

import { Sheet, EditUserModal, ChangePasswordModal, TwoFactorModal } from "./profile-dialogs"
import "./account.css"

type ParsedUA = { isMobile: boolean; os: string; browser: string }

const sessionDateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })

function parseUA(ua: string): ParsedUA {
  const isMobile = /Mobile|Android|iPhone|iPad/.test(ua)
  let os = "Unknown"
  if (/Mac OS X/.test(ua)) os = "macOS"
  else if (/Windows/.test(ua)) os = "Windows"
  else if (/Android/.test(ua)) os = "Android"
  else if (/iPhone|iPad|iOS/.test(ua)) os = "iOS"
  else if (/Linux/.test(ua)) os = "Linux"
  let browser = "Unknown"
  if (/Edg\//.test(ua)) browser = "Edge"
  else if (/Chrome\//.test(ua)) browser = "Chrome"
  else if (/Firefox\//.test(ua)) browser = "Firefox"
  else if (/Safari\//.test(ua)) browser = "Safari"
  return { isMobile, os, browser }
}

function formatSessionDate(value: Date | string | null | undefined) {
  if (!value) return "Unknown"
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return "Unknown"
  return sessionDateFormatter.format(date)
}

type ProfileSession = {
  id: string
  token: string
  createdAt?: Date | string | null
  updatedAt?: Date | string | null
  expiresAt?: Date | string | null
  userAgent?: string | null
  ipAddress?: string | null
}
type ProfilePasskey = {
  id: string
  name?: string | null
  deviceType: string
  backedUp: boolean
}
type CurrentSession = {
  user: { name: string; email: string; emailVerified: boolean; twoFactorEnabled?: boolean | null }
  session: { id: string }
}

type LoadState = "pending" | "error" | "success"

function sectionMessage(status: LoadState, name: string, retry: () => void) {
  if (status === "pending") return <Loader compact label={`Loading ${name}…`} />
  if (status === "error")
    return (
      <LoadError compact onRetry={retry} retryLabel={`Retry ${name}`}>
        Could not load {name}.
      </LoadError>
    )
  return null
}

export function ProfilePage({
  pwOpen,
  setPwOpen,
  verifyPending,
  passwordPending,
  onVerifyEmail,
  onPassword,
  current,
  isPending,
  onSignOut,
  onRetryProfile,
  onRetrySection,
  sessionsStatus,
  passkeysStatus,
  settingsStatus,
  sessions,
  passkeys,
  preferredCurrency,
  terminatingId,
  revokePending,
  updateProfilePending,
  onTerminatingIdChange,
  onRevokeSession,
  onUpdateProfile,
  passkeyPending,
  onAddPasskey,
  revokingPasskeyId,
  onRevokePasskey,
  twoFactorEnabled,
  twoFactorPending,
  twoFactorSetup,
  onEnableTwoFactor,
  onVerifyTwoFactor,
  onCloseTwoFactorSetup,
}: {
  pwOpen: boolean
  setPwOpen: (v: boolean) => void
  verifyPending: boolean
  passwordPending: boolean
  onVerifyEmail: () => void
  onPassword: PasswordChange
  current: CurrentSession | null | undefined
  isPending: boolean
  onRetryProfile?: () => void
  onRetrySection?: (section: "currency" | "passkeys" | "sessions") => void
  onSignOut?: () => void
  sessionsStatus: LoadState | "sign-in"
  passkeysStatus: LoadState
  settingsStatus: LoadState
  sessions: ProfileSession[]
  passkeys: ProfilePasskey[]
  preferredCurrency: string
  terminatingId: string | undefined
  revokePending: boolean
  updateProfilePending: boolean
  onTerminatingIdChange: (id: string | undefined) => void
  onRevokeSession: (token: string) => Promise<unknown>
  onUpdateProfile: (values: { name: string; preferredCurrency: Currency }) => Promise<void>
  passkeyPending: boolean
  onAddPasskey: () => Promise<void>
  revokingPasskeyId: string | undefined
  onRevokePasskey: (id: string) => Promise<unknown>
  twoFactorEnabled: boolean
  twoFactorPending: boolean
  twoFactorSetup: { totpURI: string; backupCodes: string[] } | null
  onEnableTwoFactor: (password: string) => Promise<void>
  onVerifyTwoFactor: (code: string) => Promise<boolean>
  onCloseTwoFactorSetup: () => void
}) {
  const [editOpen, setEditOpen] = useState(false)
  const [twoFactorOpen, setTwoFactorOpen] = useState(false)
  const revoke = useFormRequest()
  const [passkeyToRevoke, setPasskeyToRevoke] = useState<ProfilePasskey | null>(null)

  if (isPending) return <Loader label="Loading profile…" />
  if (!current) return <LoadError onRetry={onRetryProfile}>Could not load profile.</LoadError>

  const user = current.user
  const currentSessionId = current.session.id

  return (
    <div className="opScreen recordPage">
      <HeadingBar title="Profile" />
      <div className="accountDesk">
        <div className="accountSummary">
          <div className="opStack">
            <h2>Account</h2>{" "}
            <div className="identity">
              <b className="opAvatar">{user.name.slice(0, 1)}</b>
              <div className="opStack opTight">
                <span className="opBold">{user.name}</span>
                <span className="opMuted">{user.email}</span>
                <div className="opMuted">
                  {sectionMessage(settingsStatus, "currency", () => onRetrySection?.("currency")) ?? (
                    <>Preferred currency: {preferredCurrency}</>
                  )}
                </div>
                <div className="opRow">
                  <span className="opMuted">Two-factor authentication:</span>
                  <span className="opBadge">{twoFactorEnabled ? "Enabled" : "Not enabled"}</span>
                </div>
              </div>
            </div>
            <div className="opRow">
              <Button className="primary" disabled={settingsStatus !== "success"} onClick={() => setEditOpen(true)}>
                Edit
              </Button>
              <Button onClick={() => setPwOpen(true)}>Change password</Button>
              {!twoFactorEnabled && <Button onClick={() => setTwoFactorOpen(true)}>Enable 2FA</Button>}
            </div>
          </div>

          {!user.emailVerified && (
            <div role="alert" className="opAlert">
              <strong>Verify your email address</strong>
              <div className="opStack">
                <span>
                  Please verify your email address. Check your inbox for the verification email. If you haven&rsquo;t
                  received it, click below to resend.
                </span>
                <Button
                  onClick={onVerifyEmail}
                  disabled={verifyPending}
                  aria-busy={verifyPending}
                  className="danger"
                  data-agent-confirm="Confirm action"
                >
                  Resend verification email
                </Button>
              </div>
            </div>
          )}
        </div>
        <div>
          <Panel
            title="Passkeys"
            description="Use biometrics, a device PIN, or a security key to sign in without your password."
            actions={
              <Button onClick={onAddPasskey} disabled={passkeyPending} aria-busy={passkeyPending}>
                Add passkey
              </Button>
            }
          >
            {sectionMessage(passkeysStatus, "passkeys", () => onRetrySection?.("passkeys")) ??
              (passkeys.length === 0 ? (
                <EmptyState compact>No passkeys registered yet.</EmptyState>
              ) : (
                <div className="opStack">
                  {passkeys.map((passkey) => (
                    <div key={passkey.id} className="opBetween">
                      <div className="opStack opTight">
                        <span className="opBold">
                          {passkey.name === user.email ? "Privé passkey" : passkey.name || "Passkey"}
                        </span>
                        <span className="opMuted">
                          {passkey.deviceType}
                          {passkey.backedUp ? " · Backed up" : ""}
                        </span>
                      </div>
                      <div className="opRow">
                        <span className="opBadge">Registered</span>
                        <Button
                          onClick={() => {
                            revoke.reset()
                            setPasskeyToRevoke(passkey)
                          }}
                          disabled={revokingPasskeyId === passkey.id || revokingPasskeyId !== undefined}
                          aria-busy={revokingPasskeyId === passkey.id}
                          className="danger"
                          data-agent-confirm="Confirm action"
                        >
                          Revoke
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
          </Panel>

          <Panel title="Active sessions" description="Devices currently signed in to your account.">
            {sessionMessage(sessionsStatus, () => onRetrySection?.("sessions"), onSignOut) ??
              (sessions.length === 0 ? (
                <EmptyState compact>No active sessions.</EmptyState>
              ) : (
                <div className="opStack">
                  {sessions.map((s) => {
                    const ua = parseUA(s.userAgent ?? "")
                    const isCurrent = s.id === currentSessionId
                    return (
                      <div key={s.id} className="sessionRow">
                        {ua.isMobile ? <IconDeviceMobile size={16} /> : <IconDeviceLaptop size={16} />}
                        <div className="opStack opTight">
                          <span>
                            {s.ipAddress && `${s.ipAddress}, `}
                            {s.userAgent ? `${ua.os}, ${ua.browser}` : "Unknown device"}{" "}
                            {isCurrent && <span className="opBadge">This session</span>}
                          </span>
                          <span className="opMuted">
                            Signed in: {formatSessionDate(s.createdAt)} · Last active: {formatSessionDate(s.updatedAt)}{" "}
                            · Expires: {formatSessionDate(s.expiresAt)}
                          </span>
                        </div>
                        <Button
                          onClick={async () => {
                            onTerminatingIdChange(s.id)
                            await onRevokeSession(s.token)
                          }}
                          disabled={revokePending && terminatingId === s.id}
                          className="danger"
                          data-agent-confirm="Confirm action"
                        >
                          {revokePending && terminatingId === s.id ? (
                            <span role="status">Loading…</span>
                          ) : isCurrent ? (
                            "Sign out"
                          ) : (
                            "Terminate"
                          )}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              ))}
          </Panel>
        </div>
      </div>

      <Suspense fallback={<Loader />}>
        {editOpen && (
          <EditUserModal
            key={preferredCurrency + String(editOpen)}
            open={editOpen}
            onOpenChange={setEditOpen}
            initialName={user.name}
            initialCurrency={preferredCurrency}
            submitting={updateProfilePending}
            onUpdate={async (values) => {
              await onUpdateProfile(values)
              setEditOpen(false)
            }}
          />
        )}
        {pwOpen && (
          <ChangePasswordModal
            open={pwOpen}
            onOpenChange={setPwOpen}
            submitting={passwordPending}
            handleSubmit={onPassword}
          />
        )}
        {passkeyToRevoke && (
          <Sheet
            pending={revokingPasskeyId === passkeyToRevoke.id}
            title="Revoke passkey"
            error={revoke.error}
            opened
            onClose={() => setPasskeyToRevoke(null)}
          >
            <div className="opStack">
              <span>
                This will remove this passkey from your account. You will no longer be able to use it to sign in.
              </span>
              <div className="opEnd">
                <Button disabled={revokingPasskeyId === passkeyToRevoke.id} onClick={() => setPasskeyToRevoke(null)}>
                  Cancel
                </Button>
                <Button
                  onClick={async () => {
                    await revoke.run(
                      () => onRevokePasskey(passkeyToRevoke.id),
                      () => setPasskeyToRevoke(null),
                    )
                  }}
                  disabled={revokingPasskeyId === passkeyToRevoke.id}
                  aria-busy={revokingPasskeyId === passkeyToRevoke.id}
                  className="danger"
                  data-agent-confirm="Confirm action"
                >
                  Revoke passkey
                </Button>
              </div>
            </div>
          </Sheet>
        )}
        {twoFactorOpen && (
          <TwoFactorModal
            key={String(twoFactorOpen)}
            open={twoFactorOpen}
            onOpenChange={(open) => {
              setTwoFactorOpen(open)
              if (!open) onCloseTwoFactorSetup()
            }}
            setup={twoFactorSetup}
            submitting={twoFactorPending}
            onEnable={onEnableTwoFactor}
            onVerify={onVerifyTwoFactor}
          />
        )}
      </Suspense>
    </div>
  )
}

function sessionMessage(status: LoadState | "sign-in", retry: () => void, onSignOut?: () => void) {
  if (status !== "sign-in") return sectionMessage(status, "sessions", retry)
  return (
    <div className="pageState" data-compact="" role="status">
      <span>Sign out and sign back in to view active sessions.</span>
      {onSignOut && (
        <Button onClick={onSignOut} data-agent-confirm="Sign out">
          Sign out
        </Button>
      )}
    </div>
  )
}
