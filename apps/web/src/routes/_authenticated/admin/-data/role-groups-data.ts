import { trpc } from "@/utils/trpc"

export const roleGroupsQueryOptions = () => trpc.roleGroups.list.queryOptions()
export const roleGroupPermissionsQueryOptions = () => trpc.roleGroups.permissions.queryOptions()
