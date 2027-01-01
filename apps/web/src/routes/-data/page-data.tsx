import type { ReactNode } from "react"

import Loader from "@/components/loader"
import { LoadError } from "@/components/page-state"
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
  if (missing && !failed.length) return <Loader label={`Loading ${resource}…`} />

  const retrying = failed.some((query) => query.isFetching)
  const retry = () => {
    for (const query of failed) void query.refetch()
  }
  return (
    <>
      {!failed.length ? null : retrying ? (
        <Loader compact label={`Updating ${resource}…`} />
      ) : (
        <LoadError compact={!missing} onRetry={retry}>
          {missing ? `Could not load ${resource}.` : `Could not update ${resource}. Showing previously loaded data.`}
        </LoadError>
      )}
      {!missing && children}
    </>
  )
}
