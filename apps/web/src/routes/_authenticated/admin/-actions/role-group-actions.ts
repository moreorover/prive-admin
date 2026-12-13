import { notifications } from "@mantine/notifications"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { trpc } from "@/utils/trpc"

export function useRoleGroupActions() {
  const queryClient = useQueryClient()
  const invalidate = async () => queryClient.invalidateQueries({ queryKey: trpc.roleGroups.list.queryKey() })
  const create = useMutation({
    ...trpc.roleGroups.create.mutationOptions(),
    onSuccess: async () => {
      await invalidate()
      notifications.show({ color: "green", message: "Role group created" })
    },
  })
  const update = useMutation({
    ...trpc.roleGroups.update.mutationOptions(),
    onSuccess: async () => {
      await invalidate()
      notifications.show({ color: "green", message: "Role permissions updated" })
    },
  })
  const assign = useMutation({
    ...trpc.roleGroups.assign.mutationOptions(),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: trpc.roleGroups.user.queryKey({ userId: variables.userId }) })
    },
  })
  const unassign = useMutation({
    ...trpc.roleGroups.unassign.mutationOptions(),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: trpc.roleGroups.user.queryKey({ userId: variables.userId }) })
    },
  })
  return { create, update, assign, unassign }
}
