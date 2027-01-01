import type { ReactNode } from "react"

import { IconAlertCircle, IconInbox } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"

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
