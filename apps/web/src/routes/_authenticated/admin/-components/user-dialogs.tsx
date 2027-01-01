import type { FormEvent } from "react"

import { Button } from "@ui-sdk/react/button"
import { useState } from "react"

import { useFormRequest } from "@/lib/use-form-request"
import { Entry } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-sheet"
import { FormActions } from "@/routes/-components/form-actions"
import { Pick } from "@/routes/-components/select-field"

type UserRecord = {
  id: string
  name: string
  email: string
  role?: string
  banned?: boolean | null
  createdAt: Date | string
}

export function CreateUserDialog({
  opened,
  pending,
  onClose,
  onSubmit,
}: {
  opened: boolean
  pending: boolean
  onClose: () => void
  onSubmit: (values: { name: string; email: string; password: string; role: "admin" | "user" }) => Promise<unknown>
}) {
  const request = useFormRequest()
  const [values, setValues] = useState<{ name: string; email: string; password: string; role: "admin" | "user" }>({
    name: "",
    email: "",
    password: "",
    role: "user",
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await request.run(() => onSubmit(values), onClose)
  }

  return (
    <Sheet error={request.error} title="Create user" opened={opened} onClose={onClose} pending={pending}>
      <form onSubmit={handleSubmit}>
        <div className="opStack">
          <Entry
            label="Name"
            required={true}
            value={values.name}
            onChange={(event) => setValues({ ...values, name: event })}
          />
          <Entry
            label="Email"
            required={true}
            value={values.email}
            type="email"
            onChange={(event) => setValues({ ...values, email: event })}
          />
          <Entry
            label="Temporary password"
            required={true}
            value={values.password}
            minLength={8}
            onChange={(event) => setValues({ ...values, password: event })}
            type="password"
          />
          <Pick
            label="Role"
            value={values.role}
            data={["user", "admin"]}
            onChange={(role) => setValues({ ...values, role: role === "admin" ? "admin" : "user" })}
          />
          <FormActions pending={pending} onClose={onClose} label="Create user" />
        </div>
      </form>
    </Sheet>
  )
}

export function EditUserDialog({
  user,
  opened,
  pending,
  onClose,
  onSubmit,
}: {
  user: UserRecord | null
  opened: boolean
  pending: boolean
  onClose: () => void
  onSubmit: (values: { userId: string; data: { name: string; email: string } }) => Promise<unknown>
}) {
  const [name, setName] = useState(user?.name ?? "")
  const [email, setEmail] = useState(user?.email ?? "")
  const request = useFormRequest()
  if (!user) return null

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await request.run(() => onSubmit({ userId: user.id, data: { name, email } }), onClose)
  }

  return (
    <Sheet error={request.error} title={`Edit ${user.name}`} opened={opened} onClose={onClose} pending={pending}>
      <form onSubmit={handleSubmit}>
        <div className="opStack">
          <Entry label="Name" required={true} value={name} onChange={(event) => setName(event)} />
          <Entry label="Email" required={true} value={email} type="email" onChange={(event) => setEmail(event)} />
          <FormActions pending={pending} onClose={onClose} label="Save changes" />
        </div>
      </form>
    </Sheet>
  )
}

export function PasswordDialog({
  user,
  opened,
  pending,
  onClose,
  onSubmit,
}: {
  user: UserRecord | null
  opened: boolean
  pending: boolean
  onClose: () => void
  onSubmit: (values: { userId: string; newPassword: string }) => Promise<unknown>
}) {
  const [newPassword, setNewPassword] = useState("")
  const request = useFormRequest()
  if (!user) return null

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await request.run(() => onSubmit({ userId: user.id, newPassword }), onClose)
  }

  return (
    <Sheet
      error={request.error}
      title={`Set password for ${user.name}`}
      opened={opened}
      onClose={onClose}
      pending={pending}
    >
      <form onSubmit={handleSubmit}>
        <div className="opStack">
          <Entry
            label="New password"
            required={true}
            value={newPassword}
            minLength={8}
            onChange={(event) => setNewPassword(event)}
            type="password"
          />
          <FormActions pending={pending} onClose={onClose} label="Update password" />
        </div>
      </form>
    </Sheet>
  )
}

export function RoleDialog({
  user,
  opened,
  pending,
  onClose,
  onSubmit,
}: {
  user: UserRecord | null
  opened: boolean
  pending: boolean
  onClose: () => void
  onSubmit: (values: { userId: string; role: "admin" | "user" }) => Promise<unknown>
}) {
  const [role, setRole] = useState<"admin" | "user">(user?.role?.split(",")[0] === "admin" ? "admin" : "user")
  const request = useFormRequest()
  if (!user) return null

  const handleSubmit = async () => {
    await request.run(() => onSubmit({ userId: user.id, role }), onClose)
  }

  return (
    <Sheet
      error={request.error}
      title={`Change role for ${user.name}`}
      opened={opened}
      onClose={onClose}
      pending={pending}
    >
      <div className="opStack">
        <Pick
          label="Role"
          value={role}
          data={["user", "admin"]}
          onChange={(next) => setRole(next === "admin" ? "admin" : "user")}
        />
        <div className="opEnd">
          <Button type="button" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={pending} aria-busy={pending} className="primary">
            {pending ? "Saving…" : "Save role"}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}

export type { UserRecord }
