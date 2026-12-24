import { Button } from "@ui-sdk/react/button"

import { ClientDate } from "@/components/client-date"
import { Sheet } from "@/routes/-components/console-layout"

import type { AdminSession } from "../-data/users-data"
import type { UserRecord } from "./user-dialogs"

export function SessionsDialog({
  user,
  sessions,
  loading,
  pending,
  onClose,
  onRevoke,
}: {
  user: UserRecord | null
  sessions: AdminSession[]
  loading: boolean
  pending: boolean
  onClose: () => void
  onRevoke: (sessionToken: string) => Promise<unknown>
}) {
  return (
    <Sheet title={user ? `Sessions for ${user.name}` : "User sessions"} opened={Boolean(user)} onClose={onClose}>
      {loading ? (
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
                    await onRevoke(session.token)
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
