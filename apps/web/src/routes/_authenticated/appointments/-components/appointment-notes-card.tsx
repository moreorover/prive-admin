import { Button, Card, Group, Modal, Stack, Text, Textarea, Title } from "@mantine/core"
import { useForm } from "@mantine/form"
import { IconPlus } from "@tabler/icons-react"
import { useState } from "react"

import { ClientDate } from "@/components/client-date"

type Note = { id: string; note: string; createdAt: string | Date; createdBy?: { name: string } | null }

export function AppointmentNotesCard({
  notes,
  canCreate,
  loading,
  onCreate,
}: {
  notes: Note[]
  canCreate: boolean
  loading: boolean
  onCreate: (values: { note: string }) => Promise<unknown>
}) {
  const [open, setOpen] = useState(false)
  const form = useForm({
    initialValues: { note: "" },
    validate: { note: (value) => (value.trim() ? null : "Note cannot be empty") },
  })

  return (
    <Card withBorder>
      <Group justify="space-between" mb="sm">
        <Title order={5}>Notes</Title>
        {canCreate && (
          <Button variant="subtle" size="xs" leftSection={<IconPlus size={12} />} onClick={() => setOpen(true)}>
            Add note
          </Button>
        )}
      </Group>
      {notes.length > 0 ? (
        <Stack gap="xs">
          {notes.map((note) => (
            <Card key={note.id} withBorder padding="sm">
              <Text size="sm">{note.note}</Text>
              <Text size="xs" c="dimmed" mt={4}>
                {note.createdBy?.name ?? "Unknown"} · <ClientDate date={note.createdAt} />
              </Text>
            </Card>
          ))}
        </Stack>
      ) : (
        <Text size="sm" c="dimmed">
          No notes.
        </Text>
      )}
      <Modal
        opened={open}
        onClose={() => {
          setOpen(false)
          form.reset()
        }}
        title="Add note"
      >
        <form
          onSubmit={form.onSubmit(async (values) => {
            await onCreate(values)
            setOpen(false)
            form.reset()
          })}
        >
          <Stack>
            <Textarea label="Note" placeholder="Write a note…" minRows={3} {...form.getInputProps("note")} />
            <Button type="submit" loading={loading}>
              Add note
            </Button>
          </Stack>
        </form>
      </Modal>
    </Card>
  )
}
