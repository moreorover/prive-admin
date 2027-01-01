import { Button } from "@ui-sdk/react/button"
import z from "zod"

import { useFields } from "@/lib/use-fields"
import { Entry, Tick } from "@/routes/-components/console-fields"

const schema = z.object({
  email: z.email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  rememberMe: z.boolean(),
})

export type SignInValues = z.infer<typeof schema>

export default function SignInForm({
  submitting,
  passkeySubmitting,
  handleSubmit,
  handlePasskeySignIn,
}: {
  submitting: boolean
  passkeySubmitting: boolean
  handleSubmit: (values: SignInValues) => void
  handlePasskeySignIn: () => void
}) {
  const form = useFields<SignInValues>({ email: "", password: "", rememberMe: true }, schema)

  return (
    <div className="opStack">
      <div className="opStack">
        <Button
          type="button"
          onClick={handlePasskeySignIn}
          disabled={passkeySubmitting || submitting}
          aria-busy={passkeySubmitting}
        >
          {passkeySubmitting ? "Signing in…" : "Sign in with a passkey"}
        </Button>
        <span className="opMuted">Use your device PIN, biometrics, or security key.</span>
      </div>
      <div className="authDivider">or use your password</div>
      <form onSubmit={form.submit(handleSubmit)}>
        <div className="opStack">
          <Entry label="Email" type="email" autoComplete="username" {...form.field("email")} />
          <Entry label="Password" autoComplete="current-password" {...form.field("password")} type="password" />
          <Tick label="Remember me" checked={form.values.rememberMe} onChange={(v) => form.set("rememberMe", v)} />
          <Button type="submit" disabled={passkeySubmitting || submitting} aria-busy={submitting} className="primary">
            {submitting ? "Signing in…" : "Sign In"}
          </Button>
        </div>
      </form>
    </div>
  )
}
