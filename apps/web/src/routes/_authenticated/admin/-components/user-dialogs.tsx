import type { FormEvent } from "react"

import { Button, Checkbox, Group, Modal, PasswordInput, Select, Stack, TextInput } from "@mantine/core"
import { useState } from "react"

const userRoleOptions = ["user", "receptionist", "finance", "manager", "admin"] as const
const userRoles = new Set(userRoleOptions)
type UserRole = (typeof userRoleOptions)[number]
function isUserRole(value: string | null | undefined): value is UserRole {
  return typeof value === "string" && userRoles.has(value as UserRole)
}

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
  onSubmit: (values: { name: string; email: string; password: string; role: UserRole }) => Promise<unknown>
}) {
  const [values, setValues] = useState<{ name: string; email: string; password: string; role: UserRole }>({
    name: "",
    email: "",
    password: "",
    role: "user",
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await onSubmit(values)
    onClose()
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Create user" centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          <TextInput
            label="Name"
            required
            value={values.name}
            onChange={(event) => setValues({ ...values, name: event.currentTarget.value })}
          />
          <TextInput
            label="Email"
            type="email"
            required
            value={values.email}
            onChange={(event) => setValues({ ...values, email: event.currentTarget.value })}
          />
          <PasswordInput
            label="Temporary password"
            required
            minLength={8}
            value={values.password}
            onChange={(event) => setValues({ ...values, password: event.currentTarget.value })}
          />
          <Select
            label="Role"
            data={userRoleOptions}
            value={values.role}
            onChange={(role) => setValues({ ...values, role: isUserRole(role) ? role : "user" })}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              Create user
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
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
  if (!user) return null

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await onSubmit({ userId: user.id, data: { name, email } })
    onClose()
  }

  return (
    <Modal opened={opened} onClose={onClose} title={`Edit ${user.name}`} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          <TextInput label="Name" required value={name} onChange={(event) => setName(event.currentTarget.value)} />
          <TextInput
            label="Email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              Save changes
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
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
  if (!user) return null

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await onSubmit({ userId: user.id, newPassword })
    onClose()
  }

  return (
    <Modal opened={opened} onClose={onClose} title={`Set password for ${user.name}`} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          <PasswordInput
            label="New password"
            required
            minLength={8}
            value={newPassword}
            onChange={(event) => setNewPassword(event.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              Update password
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}

export function RoleDialog({
  user,
  opened,
  pending,
  onClose,
  onSubmit,
  roleGroups,
  assignedRoleGroups,
  onRoleGroupsChange,
}: {
  user: UserRecord | null
  opened: boolean
  pending: boolean
  onClose: () => void
  onSubmit: (values: { userId: string; role: UserRole }) => Promise<unknown>
  roleGroups: Array<{ id: string; name: string; key: string }>
  assignedRoleGroups: Array<{ id: string; name: string; key: string }>
  onRoleGroupsChange: (userId: string, roleGroupIds: string[]) => Promise<unknown>
}) {
  const [role, setRole] = useState<UserRole>(
    isUserRole(user?.role?.split(",")[0]) ? (user.role!.split(",")[0] as UserRole) : "user",
  )
  if (!user) return null

  const handleSubmit = async () => {
    await onSubmit({ userId: user.id, role })
    onClose()
  }

  return (
    <Modal opened={opened} onClose={onClose} title={`Change role for ${user.name}`} centered>
      <Stack>
        <Select
          label="Role"
          data={userRoleOptions}
          value={role}
          onChange={(next) => setRole(isUserRole(next) ? next : "user")}
        />
        <Checkbox.Group
          label="Permission groups"
          description="Groups define the user's effective actions."
          value={assignedRoleGroups.map((group) => group.id)}
          onChange={(values) => void onRoleGroupsChange(user.id, values)}
        >
          <Stack gap="xs" mt="xs">
            {roleGroups.map((group) => (
              <Checkbox key={group.id} value={group.id} label={`${group.name} (${group.key})`} />
            ))}
          </Stack>
        </Checkbox.Group>
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={pending} onClick={handleSubmit}>
            Save role
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export type { UserRecord }
