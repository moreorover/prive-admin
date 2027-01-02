import { Button } from "@ui-sdk/react/button"
import { DialogClose } from "@ui-sdk/react/dialog"
import { lazy, Suspense, useState, type ComponentType, type ComponentProps } from "react"

import { useFormRequest } from "@/lib/use-form-request"
import { Entry } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-sheet"

const QRCodeSVG = lazy<ComponentType<ComponentProps<typeof import("qrcode.react").QRCodeSVG>>>(() =>
  import("qrcode.react")
    .then(({ QRCodeSVG }) => ({ default: QRCodeSVG }))
    .catch(() => ({ default: () => <span role="alert">QR code unavailable. Use the setup URI below.</span> })),
)

export function TwoFactorModal({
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
  const request = useFormRequest()
  const verify = async () => {
    if (await onVerify(code)) onOpenChange(false)
  }

  return (
    <Sheet
      error={request.error}
      pending={submitting}
      title="Enable two-factor authentication"
      opened={open}
      onClose={() => onOpenChange(false)}
    >
      {setup ? (
        <div className="opStack">
          <span>Scan this QR code with your authenticator app:</span>
          <div className="opCenter">
            <Suspense fallback={<span role="status">Loading QR code…</span>}>
              <QRCodeSVG
                value={setup.totpURI}
                size={192}
                marginSize={4}
                level="H"
                title="Scan with your authenticator app"
              />
            </Suspense>
          </div>
          <span>Or copy the setup URI manually:</span>
          <Entry readOnly={true} value={setup.totpURI} label="Setup URI" />
          <span className="opBold">Save these backup codes securely:</span>
          <pre>{setup.backupCodes.join("\n")}</pre>
          <Entry
            label="Authenticator code"
            error={
              code && (!/^\d+$/.test(code) || code.length > 6)
                ? "Enter the 6-digit code from your authenticator app."
                : undefined
            }
            value={code}
            autoComplete="one-time-code"
            inputMode="numeric"
            onChange={(event) => setCode(event)}
          />
          <footer>
            <DialogClose disabled={submitting}>Cancel</DialogClose>
            <Button
              onClick={() => request.run(verify)}
              disabled={submitting || !/^\d{6}$/.test(code)}
              aria-busy={submitting}
              className="primary"
            >
              {submitting ? "Verifying…" : "Verify and enable"}
            </Button>
          </footer>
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
          <footer>
            <DialogClose disabled={submitting}>Cancel</DialogClose>
            <Button
              onClick={() => request.run(() => onEnable(password))}
              disabled={submitting || !password}
              aria-busy={submitting}
              className="primary"
            >
              {submitting ? "Generating…" : "Generate setup"}
            </Button>
          </footer>
        </div>
      )}
    </Sheet>
  )
}
