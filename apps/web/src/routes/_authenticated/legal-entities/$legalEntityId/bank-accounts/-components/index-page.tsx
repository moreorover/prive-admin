import { IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"

import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
type BankAccount = { id: string; displayName: string; iban: string; currency: string; bankName: string | null }
export function BankAccountsTab({
  legalEntityId,
  legalEntity,
}: {
  legalEntityId: string
  legalEntity?: { bankAccounts: BankAccount[] }
}) {
  const accounts = legalEntity?.bankAccounts ?? []
  return (
    <>
      <div className="entityBar">
        <h2>
          Bank accounts <span>{accounts.length}</span>
        </h2>
        <Link to="/bank-transactions" search={{ entityId: legalEntityId, page: 1 }}>
          Bank transactions
        </Link>
        <Link
          className="entityAction"
          to="/legal-entities/$legalEntityId/bank-accounts/$bankAccountId"
          params={{ legalEntityId, bankAccountId: "new" }}
        >
          <IconPlus size={15} />
          New bank account
        </Link>
      </div>
      {accounts.length ? (
        <table className="entityTable" aria-label="Bank accounts">
          <thead>
            <tr>
              <th scope="col">Account</th>
              <th scope="col">IBAN</th>
              <th scope="col">Currency</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id} {...clickableRow} data-return-row={account.id}>
                <th scope="row">
                  <Link
                    data-row-action=""
                    className="accountName"
                    to="/legal-entities/$legalEntityId/bank-accounts/$bankAccountId"
                    params={{ legalEntityId, bankAccountId: account.id }}
                  >
                    {account.displayName}
                  </Link>
                  <small>{account.bankName || "—"}</small>
                </th>
                <td>
                  <Link
                    to="/bank-transactions"
                    search={{ entityId: legalEntityId, bankAccountId: account.id, page: 1 }}
                    aria-label={"Transactions for " + account.iban}
                  >
                    <code>{account.iban}</code>
                  </Link>
                </td>
                <td>{account.currency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState>No bank accounts.</EmptyState>
      )}
    </>
  )
}
