import { IconDots, IconPlus, IconShield, IconUserOff, IconUserCheck } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Menu, MenuTrigger, MenuContent, MenuItem } from "@ui-sdk/react/menu"
import { useState } from "react"

import { ClientDate } from "@/components/client-date"
import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { useFormRequest } from "@/lib/use-form-request"
import { Entry } from "@/routes/-components/console-fields"
import { HeadingBar, Toolbar } from "@/routes/-components/console-layout"
import { Pages } from "@/routes/_authenticated/customers/-components/customer-controls"
import { ConfirmDelete } from "@/routes/_authenticated/customers/-components/customer-dialogs"

import { ADMIN_USERS_PAGE_SIZE, type AdminSession } from "../-data/users-data"
import { SessionsDialog } from "./sessions-dialog"
import { CreateUserDialog, EditUserDialog, PasswordDialog, RoleDialog, type UserRecord } from "./user-dialogs"

type ActionTypes = ReturnType<typeof import("../-actions/admin-actions").useAdminActions>
type AdminActions = { [K in keyof ActionTypes]: { pending: boolean; run: ActionTypes[K]["mutateAsync"] } }
type UsersData = { users: UserRecord[]; total: number; limit?: number; offset?: number }

function AdminUsersSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <Entry label="Search" placeholder="Search by name" value={value} onChange={onChange} />
}

export function AdminUsersPage({
  page,
  searchValue,
  data,
  actions,
  sessionsUser,
  sessions,
  sessionsPending,
  sessionsError,
  onOpenSessions,
  onCloseSessions,
  onSearchChange,
  onPageChange,
}: {
  page: number
  searchValue: string
  data: UsersData | undefined
  actions: AdminActions
  sessionsUser: UserRecord | null
  sessions: AdminSession[]
  sessionsPending: boolean
  sessionsError?: boolean
  onOpenSessions: (user: UserRecord) => void
  onCloseSessions: () => void
  onSearchChange: (search: string) => void
  onPageChange: (page: number) => void
}) {
  const [createOpen, setCreateOpen] = useState(false)
  const [selected, setSelected] = useState<UserRecord | null>(null)
  const removal = useFormRequest()
  const [removeCandidate, setRemoveCandidate] = useState<UserRecord | null>(null)
  const [dialog, setDialog] = useState<"edit" | "role" | "password" | null>(null)
  const users = data?.users ?? []
  const total = data?.total ?? 0
  const closeDialog = () => {
    setDialog(null)
    setSelected(null)
  }

  return (
    <div className="opScreen">
      <HeadingBar
        title="User administration"
        count={`${total} user${total === 1 ? "" : "s"}`}
        actions={
          <Button onClick={() => setCreateOpen(true)} className="primary">
            {<IconPlus size={14} />}
            New user
          </Button>
        }
      />

      <Toolbar>
        <AdminUsersSearch value={searchValue} onChange={onSearchChange} />
      </Toolbar>
      {users.length === 0 ? (
        <EmptyState>
          {searchValue ? "No users match your search." : "No users found."}
          {searchValue && <Button onClick={() => onSearchChange("")}>Clear search</Button>}
        </EmptyState>
      ) : (
        <div className="opTable">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} {...clickableRow}>
                  <td data-label="User">
                    <span className="opBold">{user.name}</span>
                    <span className="opMuted">{user.email}</span>
                  </td>
                  <td data-label="Role">
                    <span>{user.role ?? "user"}</span>
                  </td>
                  <td data-label="Status">
                    {user.banned ? (
                      <span className="opBadge" data-decline="true">
                        Banned
                      </span>
                    ) : (
                      <span className="opBadge">Active</span>
                    )}
                  </td>
                  <td data-label="Joined">
                    <ClientDate date={user.createdAt as string} />
                  </td>
                  <td>
                    <Menu>
                      <MenuTrigger data-row-action="" aria-label={`Actions for ${user.name}`}>
                        <IconDots size={18} />
                      </MenuTrigger>

                      <MenuContent align="end" sideOffset={4}>
                        <MenuItem
                          value="Edit details"
                          onSelect={() => {
                            setSelected(user)
                            setDialog("edit")
                          }}
                        >
                          Edit details
                        </MenuItem>
                        <MenuItem value="View sessions" onSelect={() => onOpenSessions(user)}>
                          View sessions
                        </MenuItem>
                        <MenuItem
                          value="Change role"
                          onSelect={() => {
                            setSelected(user)
                            setDialog("role")
                          }}
                        >
                          {<IconShield size={15} />}
                          Change role
                        </MenuItem>
                        <MenuItem
                          value="Set password"
                          onSelect={() => {
                            setSelected(user)
                            setDialog("password")
                          }}
                        >
                          Set password
                        </MenuItem>
                        {user.banned ? (
                          <MenuItem
                            value="Unban user"
                            onSelect={() => void actions.unbanUser.run({ userId: user.id }).catch(() => undefined)}
                            data-agent-confirm="Unban user"
                          >
                            {<IconUserCheck size={15} />}
                            Unban user
                          </MenuItem>
                        ) : (
                          <MenuItem
                            value="Ban user"
                            onSelect={() =>
                              void actions.banUser
                                .run({
                                  userId: user.id,
                                  banReason: "Suspended by administrator",
                                })
                                .catch(() => undefined)
                            }
                            data-agent-confirm="Ban user"
                          >
                            {<IconUserOff size={15} />}
                            Ban user
                          </MenuItem>
                        )}
                        <MenuItem
                          value="Revoke all sessions"
                          onSelect={() => void actions.revokeSessions.run({ userId: user.id }).catch(() => undefined)}
                          data-agent-confirm="Revoke all sessions"
                        >
                          Revoke all sessions
                        </MenuItem>
                        <MenuItem
                          value="Impersonate user"
                          onSelect={() => void actions.impersonateUser.run({ userId: user.id }).catch(() => undefined)}
                          data-agent-confirm="Impersonate user"
                        >
                          Impersonate user
                        </MenuItem>

                        <MenuItem
                          value="Remove user"
                          onSelect={() => setRemoveCandidate(user)}
                          data-agent-confirm="Remove user"
                        >
                          Remove user
                        </MenuItem>
                      </MenuContent>
                    </Menu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pages page={page} size={ADMIN_USERS_PAGE_SIZE} count={total} change={onPageChange} />

      <CreateUserDialog
        key={String(createOpen)}
        opened={createOpen}
        pending={actions.createUser.pending}
        onClose={() => setCreateOpen(false)}
        onSubmit={(values) => actions.createUser.run(values)}
      />
      <EditUserDialog
        key={`edit-${selected?.id ?? "none"}`}
        user={selected}
        opened={dialog === "edit"}
        pending={actions.updateUser.pending}
        onClose={closeDialog}
        onSubmit={(values) => actions.updateUser.run(values)}
      />
      <RoleDialog
        key={`role-${selected?.id ?? "none"}`}
        user={selected}
        opened={dialog === "role"}
        pending={actions.setRole.pending}
        onClose={closeDialog}
        onSubmit={(values) => actions.setRole.run(values)}
      />
      <PasswordDialog
        key={`password-${selected?.id ?? "none"}`}
        user={selected}
        opened={dialog === "password"}
        pending={actions.setPassword.pending}
        onClose={closeDialog}
        onSubmit={(values) => actions.setPassword.run(values)}
      />
      {removeCandidate && (
        <ConfirmDelete
          title="Remove user"
          error={removal.error}
          description={"Permanently remove " + removeCandidate.name + "? This cannot be undone."}
          pending={actions.removeUser.pending}
          close={() => {
            removal.reset()
            setRemoveCandidate(null)
          }}
          remove={() => {
            void removal.run(
              () => actions.removeUser.run({ userId: removeCandidate.id }),
              () => setRemoveCandidate(null),
            )
          }}
        />
      )}
      <SessionsDialog
        key={sessionsUser?.id}
        failed={sessionsError}
        user={sessionsUser}
        sessions={sessions}
        loading={sessionsPending}
        pending={actions.revokeSession.pending}
        onClose={onCloseSessions}
        onRevoke={(sessionToken) => actions.revokeSession.run({ sessionToken })}
      />
    </div>
  )
}
