import { Button } from "@ui-sdk/react/button"
import { z } from "zod"

import { useFields } from "@/lib/use-fields"
import { Entry, Tick } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-layout"
export type PasswordChange = (values: { password: string; currentPassword: string; signOut: boolean }) => Promise<void>
type ChangePasswordModalProps = {
  submitting: boolean
  handleSubmit: PasswordChange
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChangePasswordModal({ open, onOpenChange, submitting, handleSubmit }: ChangePasswordModalProps) {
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
