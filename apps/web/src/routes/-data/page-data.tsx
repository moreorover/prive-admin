import type { ReactNode } from "react"

import { Results } from "@/components/page-state"
type PageQuery = {
  data: unknown
  isError: boolean
  isFetching: boolean
  refetch: () => Promise<unknown>
}

export function PageData({
  queries,
  children,
  resource,
}: {
  children: ReactNode
  queries: PageQuery[]
  resource: string
}) {
  const failed = queries.filter((query) => query.isError)
  const missing = queries.some((query) => query.data === undefined)

  const retrying = failed.some((query) => query.isFetching)
  const retry = () => {
    for (const query of failed) void query.refetch()
  }
  return (
    <Results resource={resource} ready={!missing} failed={failed.length > 0} updating={retrying} onRetry={retry}>
      {children}
    </Results>
  )
}
