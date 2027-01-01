import type { ReactNode } from "react"

import { IconAlertCircle, IconInbox } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"

import Loader from "./loader"

type StateProps = { children: ReactNode; compact?: boolean }

export function EmptyState({ children, compact }: StateProps) {
  return (
    <div className="pageState" data-compact={compact || undefined} role="status">
      {!compact && <IconInbox size={22} aria-hidden />}
      {children}
    </div>
  )
}

export function LoadError({ children, compact, onRetry }: StateProps & { onRetry?: () => void }) {
  return (
    <div className="pageState" data-compact={compact || undefined} role="alert">
      <IconAlertCircle size={18} aria-hidden />
      <span>{children}</span>
      {onRetry && (
        <Button type="button" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

type PageQuery = {
  data: unknown
  isError: boolean
  isFetching: boolean
  refetch: () => Promise<unknown>
}

export function PageData({ queries, children, resource }: StateProps & { queries: PageQuery[]; resource: string }) {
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
