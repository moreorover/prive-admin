import { Alert } from "@mantine/core"
import { IconLock } from "@tabler/icons-react"

export function PermissionNotice({ resource }: { resource: string }) {
  return (
    <Alert icon={<IconLock size={16} />} color="gray" title="Access limited">
      You do not have permission to view {resource}.
    </Alert>
  )
}
