import { Button } from "@ui-sdk/react/button"

import { ClientDate } from "@/components/client-date"
import { useFormRequest } from "@/lib/use-form-request"
import { Sheet } from "@/routes/-components/console-sheet"

import type { AdminSession } from "../-data/users-data"
import type { UserRecord } from "./user-dialogs"

export function SessionsDialog({
  user,
  sessions,
  loading,
  failed,
  pending,
  onClose,
  onRevoke,
}: {
  user: UserRecord | null
  sessions: AdminSession[]
  loading: boolean
  failed?: boolean
  pending: boolean
  onClose: () => void
  onRevoke: (sessionToken: string) => Promise<unknown>
}) {
  const request = useFormRequest()
  return (
    <Sheet
      pending={pending}
      error={failed ? "Could not load sessions. Reopen to retry." : request.error}
      title={user ? `Sessions for ${user.name}` : "User sessions"}
      opened={Boolean(user)}
      onClose={onClose}
    >
      {failed ? null : loading ? (
        <span role="status">Loading…</span>
      ) : sessions.length === 0 ? (
        <span className="opMuted">No active sessions.</span>
      ) : (
        <div className="opStack">
          {sessions.map((session) => (
            <div key={session.id} className="opCard">
              <div className="opStack">
                <span className="opBold">{session.userAgent || "Unknown device"}</span>
                <div className="opGrid">
                  <div>
                    <span className="opMuted">Started</span>
                    <ClientDate date={session.createdAt} />
                  </div>
                  <div>
                    <span className="opMuted">Expires</span>
                    <ClientDate date={session.expiresAt} />
                  </div>
                  <div>
                    <span className="opMuted">IP address</span>
                    <span>{session.ipAddress || "—"}</span>
                  </div>
                </div>
                <Button
                  onClick={async () => {
                    await request.run(() => onRevoke(session.token))
                  }}
                  disabled={pending}
                  aria-busy={pending}
                  className="danger"
                  data-agent-confirm="Confirm action"
                >
                  Revoke session
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  )
}
