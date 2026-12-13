import type { ReactNode } from "react"

import { Group, Stack, Text, Title } from "@mantine/core"

import { formatPageRange } from "@/lib/resource-pagination"

export function AppointmentResourceHeader({
  title,
  page,
  pageSize,
  itemCount,
  totalCount,
  action,
}: {
  title: string
  page: number
  pageSize: number
  itemCount: number
  totalCount: number
  action?: ReactNode
}) {
  return (
    <Group justify="space-between" mb="sm">
      <Stack gap={0}>
        <Title order={5}>{title}</Title>
        <Text size="xs" c="dimmed">
          {formatPageRange({ page, pageSize, itemCount, totalCount })}
        </Text>
      </Stack>
      {action}
    </Group>
  )
}
