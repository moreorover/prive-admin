import type { Permission } from "@prive-admin-tanstack/api/authorization"

import {
  Button,
  Checkbox,
  Container,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core"
import { useState } from "react"

import { PageHeader } from "@/components/page-header"
import { Section } from "@/components/section"

type RoleGroup = {
  id: string
  key: string
  name: string
  description: string | null
  isSystem: boolean
  permissions: string[]
}
type PermissionDefinition = { permission: Permission; resource: string; action: string }

export function RoleGroupsPage({
  groups,
  permissions,
  onCreate,
  onUpdate,
  pending,
}: {
  groups: RoleGroup[]
  permissions: PermissionDefinition[]
  onCreate: (input: { key: string; name: string; description: string; permissions: Permission[] }) => Promise<unknown>
  onUpdate: (input: { id: string; name: string; description: string; permissions: Permission[] }) => Promise<unknown>
  pending: boolean
}) {
  const [opened, setOpened] = useState(false)
  const [editing, setEditing] = useState<RoleGroup | null>(null)
  const [name, setName] = useState("")
  const [key, setKey] = useState("")
  const [description, setDescription] = useState("")
  const [selected, setSelected] = useState<Permission[]>([])
  const open = (group?: RoleGroup) => {
    setEditing(group ?? null)
    setName(group?.name ?? "")
    setKey(group?.key ?? "")
    setDescription(group?.description ?? "")
    setSelected(
      group?.permissions.filter((permission): permission is Permission =>
        permissions.some((item) => item.permission === permission),
      ) ?? [],
    )
    setOpened(true)
  }
  const submit = async () => {
    if (editing) await onUpdate({ id: editing.id, name, description, permissions: selected })
    else await onCreate({ key, name, description, permissions: selected })
    setOpened(false)
  }
  const selectedPermissions = new Set(selected)
  return (
    <Container size="xl">
      <PageHeader
        title="Role groups"
        description="Define exactly which actions each group can perform."
        actions={<Button onClick={() => open()}>New role group</Button>}
      />
      <Section padding={0}>
        <Table.ScrollContainer minWidth={720}>
          <Table verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Role</Table.Th>
                <Table.Th>Description</Table.Th>
                <Table.Th>Permissions</Table.Th>
                <Table.Th w={100} />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {groups.map((group) => (
                <Table.Tr key={group.id}>
                  <Table.Td>
                    <Text fw={600}>{group.name}</Text>
                    <Text size="xs" c="dimmed">
                      {group.key}
                      {group.isSystem ? " · system" : ""}
                    </Text>
                  </Table.Td>
                  <Table.Td>{group.description}</Table.Td>
                  <Table.Td>{group.permissions.length} actions</Table.Td>
                  <Table.Td>
                    <Button variant="subtle" size="xs" onClick={() => open(group)}>
                      Configure
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Section>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={editing ? `Configure ${editing.name}` : "Create role group"}
        size="lg"
        centered
      >
        <Stack>
          <SimpleGrid cols={2}>
            <TextInput label="Name" required value={name} onChange={(event) => setName(event.currentTarget.value)} />
            <TextInput
              label="Key"
              required
              disabled={Boolean(editing)}
              value={key}
              onChange={(event) => setKey(event.currentTarget.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
            />
          </SimpleGrid>
          <Textarea
            label="Description"
            value={description}
            onChange={(event) => setDescription(event.currentTarget.value)}
          />
          <Text fw={600}>Allowed actions</Text>
          <SimpleGrid cols={2}>
            {permissions.map((item) => (
              <Checkbox
                key={item.permission}
                label={`${item.resource} · ${item.action}`}
                checked={selectedPermissions.has(item.permission)}
                onChange={(event) =>
                  setSelected((current) =>
                    event.currentTarget.checked
                      ? [...new Set([...current, item.permission])]
                      : current.filter((value) => value !== item.permission),
                  )
                }
              />
            ))}
          </SimpleGrid>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setOpened(false)}>
              Cancel
            </Button>
            <Button loading={pending} onClick={() => void submit()} disabled={!name || !key}>
              Save permissions
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  )
}
