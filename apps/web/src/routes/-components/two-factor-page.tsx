import { Button } from "@ui-sdk/react/button"
import z from "zod"

import { useFields } from "@/lib/use-fields"
import { Entry } from "@/routes/-components/console-fields"

import { AccessLayout } from "./access-layout"
import { FormError } from "./form-error"

const schema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app"),
})

export function TwoFactorPage({
  submitting,
  submit,
  error,
}: {
  error?: string
  submitting: boolean
  submit: (v: { code: string }) => void
}) {
  const form = useFields({ code: "" }, schema)

  return (
    <AccessLayout>
      <div className="opStack">
        <h1>Two-factor verification</h1>
        <span className="opMuted">Enter the 6-digit code from your authenticator app to finish signing in.</span>
        <form onSubmit={form.submit(submit)}>
          <FormError message={error} />
          <div className="opStack">
            <Entry
              label="Authentication code"
              autoComplete="one-time-code"
              inputMode="numeric"
              autoFocus={true}
              {...form.field("code")}
            />
            <Button type="submit" disabled={submitting} aria-busy={submitting} className="primary">
              {submitting ? "Verifying…" : "Verify and sign in"}
            </Button>
          </div>
        </form>
      </div>
    </AccessLayout>
  )
}
