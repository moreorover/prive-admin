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

export function LoadError({
  children,
  compact,
  onRetry,
  retryLabel = "Try again",
}: StateProps & { onRetry?: () => void; retryLabel?: string }) {
  return (
    <div className="pageState" data-compact={compact || undefined} role="alert">
      <IconAlertCircle size={18} aria-hidden />
      <span>{children}</span>
      {onRetry && (
        <Button type="button" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  )
}

export function Results({
  resource,
  ready,
  failed,
  updating,
  onRetry,
  children,
}: {
  resource: string
  ready: boolean
  failed: boolean
  updating?: boolean
  onRetry?: () => void
  children: ReactNode
}) {
  if (!ready) {
    if (failed && !updating) return <LoadError onRetry={onRetry}>Could not load {resource}.</LoadError>
    return <Loader label={`Loading ${resource}…`} />
  }
  return (
    <>
      <RefreshState resource={resource} failed={failed} updating={updating} onRetry={onRetry} />
      {children}
    </>
  )
}

export function RefreshState({
  resource,
  failed,
  updating,
  onRetry,
}: {
  resource: string
  failed: boolean
  updating?: boolean
  onRetry?: () => void
}) {
  if (updating) return <Loader compact label={`Updating ${resource}…`} />
  if (!failed) return null
  return (
    <LoadError compact onRetry={onRetry}>
      Could not update {resource}. Showing previously loaded data.
    </LoadError>
  )
}
