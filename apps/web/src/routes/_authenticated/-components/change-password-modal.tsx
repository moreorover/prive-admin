import { z } from "zod"

import { useFields } from "@/lib/use-fields"
import { useFormRequest } from "@/lib/use-form-request"
import { Entry, Tick } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-sheet"
import { FormActions } from "@/routes/-components/form-actions"
export type PasswordChange = (values: { password: string; currentPassword: string; signOut: boolean }) => Promise<void>
type ChangePasswordModalProps = {
  submitting: boolean
  handleSubmit: PasswordChange
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChangePasswordModal({ open, onOpenChange, submitting, handleSubmit }: ChangePasswordModalProps) {
  const request = useFormRequest()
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
    <Sheet
      error={request.error}
      pending={submitting}
      title="Change password"
      opened={open}
      onClose={() => onOpenChange(false)}
    >
      <form onSubmit={form.submit((values) => request.run(() => handleSubmit(values)))}>
        <div className="opStack">
          <Entry
            label="Current password"
            required={true}
            autoComplete="current-password"
            {...form.field("currentPassword")}
            type="password"
          />
          <Entry
            label="New password"
            required={true}
            autoComplete="new-password"
            {...form.field("password")}
            type="password"
          />
          <Entry
            label="Confirm password"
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
          <FormActions pending={submitting} onClose={() => onOpenChange(false)} label="Update password" />
        </div>
      </form>
    </Sheet>
  )
}
