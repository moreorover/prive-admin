import { queryOptions, type QueryClient } from "@tanstack/react-query"

import { trpc } from "@/utils/trpc"

async function allPages<T>(load: (page: number) => Promise<{ items: T[]; totalCount: number; pageSize: number }>) {
  const first = await load(1)
  const rest = await Promise.all(
    Array.from({ length: Math.ceil(first.totalCount / first.pageSize) - 1 }, (_, i) => load(i + 2)),
  )
  return [first, ...rest].flatMap((page) => page.items)
}
export function entityDirectory(client: QueryClient) {
  return queryOptions({
    queryKey: [...trpc.legalEntities.list.queryKey(), "directory"],
    queryFn: () => allPages((page) => client.fetchQuery(trpc.legalEntities.list.queryOptions({ page, pageSize: 100 }))),
  })
}
export function salonDirectory(client: QueryClient) {
  return queryOptions({
    queryKey: [...trpc.salons.list.queryKey(), "directory"],
    queryFn: () => allPages((page) => client.fetchQuery(trpc.salons.list.queryOptions({ page, pageSize: 100 }))),
  })
}
