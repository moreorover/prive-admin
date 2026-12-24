import { IconDeviceLaptop, IconDeviceMobile } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { QRCodeSVG } from "qrcode.react"
import { useState } from "react"
import { z } from "zod"

import { isCurrency, CURRENCY_OPTIONS, type Currency } from "@/lib/currency"
import { useFields } from "@/lib/use-fields"
import { Entry, Pick, Tick } from "@/routes/-components/console-fields"
import { HeadingBar, Panel, Sheet } from "@/routes/-components/console-layout"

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

type PasswordChange = (values: { password: string; currentPassword: string; signOut: boolean }) => Promise<void>
export function ProfilePage({
  pwOpen,
  setPwOpen,
  verifyPending,
  passwordPending,
  onVerifyEmail,
  onPassword,
  current,
  isPending,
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
  const [passkeyToRevoke, setPasskeyToRevoke] = useState<ProfilePasskey | null>(null)

  if (isPending || !current) {
    return <span role="status">Loading…</span>
  }

  const user = current.user
  const currentSessionId = current.session.id

  return (
    <div className="opScreen">
      <HeadingBar title="Profile" description="Manage account details, passkeys, password, and active sessions." />
      <div className="opStack">
        <Panel
          title="Account"
          description="Your display name, email and preferred currency."
          actions={
            <div className="opRow">
              <Button onClick={() => setEditOpen(true)}>Edit</Button>
              <Button onClick={() => setPwOpen(true)}>Change password</Button>
              {!twoFactorEnabled && <Button onClick={() => setTwoFactorOpen(true)}>Enable 2FA</Button>}
            </div>
          }
        >
          <div className="opRow">
            <b className="opAvatar">{user.name.slice(0, 1)}</b>
            <div className="opStack opTight">
              <span className="opBold">{user.name}</span>
              <span className="opMuted">{user.email}</span>
              <span className="opMuted">Preferred currency: {preferredCurrency}</span>
              <div className="opRow">
                <span className="opMuted">Two-factor authentication:</span>
                <span className="opBadge">{twoFactorEnabled ? "Enabled" : "Not enabled"}</span>
              </div>
            </div>
          </div>
        </Panel>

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

        <Panel
          title="Passkeys"
          description="Use biometrics, a device PIN, or a security key to sign in without your password."
          actions={
            <Button onClick={onAddPasskey} disabled={passkeyPending} aria-busy={passkeyPending}>
              Add passkey
            </Button>
          }
        >
          {passkeys.length === 0 ? (
            <span className="opMuted">No passkeys registered yet.</span>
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
                      onClick={() => setPasskeyToRevoke(passkey)}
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
          )}
        </Panel>

        <Panel title="Active sessions" description="Devices currently signed in to your account.">
          {sessions.length === 0 ? (
            <span className="opMuted">No active sessions.</span>
          ) : (
            <div className="opStack">
              {sessions.flatMap((s) => {
                if (!s.userAgent) return []
                const ua = parseUA(s.userAgent)
                const isCurrent = s.id === currentSessionId
                return [
                  <div key={s.id} className="opRow">
                    {ua.isMobile ? <IconDeviceMobile size={16} /> : <IconDeviceLaptop size={16} />}
                    <div className="opStack opTight">
                      <span>
                        {s.ipAddress && `${s.ipAddress}, `}
                        {ua.os}, {ua.browser}
                      </span>
                      <span className="opMuted">
                        Signed in: {formatSessionDate(s.createdAt)} · Last active: {formatSessionDate(s.updatedAt)} ·
                        Expires: {formatSessionDate(s.expiresAt)}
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
                  </div>,
                ]
              })}
            </div>
          )}
        </Panel>
      </div>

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
      {pwOpen && (
        <ChangePasswordModal
          open={pwOpen}
          onOpenChange={setPwOpen}
          submitting={passwordPending}
          handleSubmit={onPassword}
        />
      )}
      <Sheet title="Revoke passkey" opened={passkeyToRevoke !== null} onClose={() => setPasskeyToRevoke(null)}>
        <div className="opStack">
          <span>This will remove this passkey from your account. You will no longer be able to use it to sign in.</span>
          <div className="opEnd">
            <Button onClick={() => setPasskeyToRevoke(null)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!passkeyToRevoke) return
                await onRevokePasskey(passkeyToRevoke.id)
                setPasskeyToRevoke(null)
              }}
              disabled={revokingPasskeyId === passkeyToRevoke?.id}
              aria-busy={revokingPasskeyId === passkeyToRevoke?.id}
              className="danger"
              data-agent-confirm="Confirm action"
            >
              Revoke passkey
            </Button>
          </div>
        </div>
      </Sheet>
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
    </div>
  )
}

function TwoFactorModal({
  open,
  onOpenChange,
  setup,
  submitting,
  onEnable,
  onVerify,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  setup: { totpURI: string; backupCodes: string[] } | null
  submitting: boolean
  onEnable: (password: string) => Promise<void>
  onVerify: (code: string) => Promise<boolean>
}) {
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const verify = async () => {
    if (await onVerify(code)) onOpenChange(false)
  }

  return (
    <Sheet title="Enable two-factor authentication" opened={open} onClose={() => onOpenChange(false)}>
      {setup ? (
        <div className="opStack">
          <span>Scan this QR code with your authenticator app:</span>
          <div className="opCenter">
            <QRCodeSVG
              value={setup.totpURI}
              size={192}
              marginSize={4}
              level="H"
              title="Scan with your authenticator app"
            />
          </div>
          <span>Or copy the setup URI manually:</span>
          <Entry readOnly={true} value={setup.totpURI} label="Setup URI" />
          <span className="opBold">Save these backup codes securely:</span>
          <pre>{setup.backupCodes.join("\n")}</pre>
          <Entry
            label="Authenticator code"
            value={code}
            autoComplete="one-time-code"
            inputMode="numeric"
            onChange={(event) => setCode(event)}
          />
          <Button
            onClick={verify}
            disabled={submitting || !/^\d{6}$/.test(code)}
            aria-busy={submitting}
            className="primary"
          >
            Verify and enable
          </Button>
        </div>
      ) : (
        <div className="opStack">
          <span>Confirm your password to generate a TOTP authenticator setup.</span>
          <Entry
            label="Current password"
            value={password}
            autoComplete="current-password"
            autoFocus={true}
            onChange={(event) => setPassword(event)}
            type="password"
          />
          <Button
            onClick={() => onEnable(password)}
            disabled={submitting || !password}
            aria-busy={submitting}
            className="primary"
          >
            Generate setup
          </Button>
        </div>
      )}
    </Sheet>
  )
}

type EditUserModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialName: string
  initialCurrency: string
  submitting: boolean
  onUpdate: (values: { name: string; preferredCurrency: Currency }) => Promise<void>
}

function EditUserModal({ open, onOpenChange, initialName, initialCurrency, submitting, onUpdate }: EditUserModalProps) {
  const safeInitialCurrency: Currency = initialCurrency === "GBP" || initialCurrency === "EUR" ? initialCurrency : "EUR"
  const form = useFields<{ name: string; preferredCurrency: Currency }>({
    name: initialName,
    preferredCurrency: safeInitialCurrency,
  })

  const handleSubmit = async (values: { name: string; preferredCurrency: Currency }) => {
    await onUpdate(values)
  }

  return (
    <Sheet title="Edit user" opened={open} onClose={() => onOpenChange(false)}>
      <form onSubmit={form.submit(handleSubmit)}>
        <div className="opStack">
          <Entry label="Full Name" required={true} {...form.field("name")} />
          <Pick
            label="Preferred Currency"
            data={CURRENCY_OPTIONS}
            value={form.values.preferredCurrency}
            onChange={(value) => {
              if (isCurrency(value)) form.set("preferredCurrency", value)
            }}
          />
          <Button type="submit" disabled={submitting} aria-busy={submitting} className="primary">
            Update
          </Button>
        </div>
      </form>
    </Sheet>
  )
}

type ChangePasswordModalProps = {
  submitting: boolean
  handleSubmit: PasswordChange
  open: boolean
  onOpenChange: (open: boolean) => void
}

function ChangePasswordModal({ open, onOpenChange, submitting, handleSubmit }: ChangePasswordModalProps) {
  const form = useFields(
    { currentPassword: "", password: "", confirmPassword: "", signOut: true },
    z
      .object({
        password: z.string().min(8, "Password must be at least 8 characters"),
        confirmPassword: z.string(),
      })
      .refine((v) => v.password === v.confirmPassword, {
        path: ["confirmPassword"],
        message: "Passwords do not match",
      }),
  )

  return (
    <Sheet pending={submitting} title="Change password" opened={open} onClose={() => onOpenChange(false)}>
      <form onSubmit={form.submit(handleSubmit)}>
        <div className="opStack">
          <Entry
            label="Current Password"
            required={true}
            autoComplete="current-password"
            {...form.field("currentPassword")}
            type="password"
          />
          <Entry
            label="New Password"
            required={true}
            autoComplete="new-password"
            {...form.field("password")}
            type="password"
          />
          <Entry
            label="Confirm Password"
            required={true}
            autoComplete="new-password"
            {...form.field("confirmPassword")}
            type="password"
          />
          <Tick
            label="Sign out other sessions"
            checked={form.values.signOut}
            onChange={(v) => form.set("signOut", v)}
          />
          <Button type="submit" disabled={submitting} aria-busy={submitting} className="primary">
            Update
          </Button>
        </div>
      </form>
    </Sheet>
  )
}
