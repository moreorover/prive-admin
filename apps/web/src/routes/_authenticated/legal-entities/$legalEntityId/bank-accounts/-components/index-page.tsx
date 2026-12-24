import { IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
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
        <h2>Bank accounts</h2>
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
      <div className="records">
        <div className="accountRow entityHead">
          <span>Account / Bank</span>
          <span>IBAN</span>
          <span>Currency</span>
        </div>
        {accounts.length ? (
          accounts.map((a) => (
            <div key={a.id} className="accountRow">
              <div>
                <Link
                  to="/legal-entities/$legalEntityId/bank-accounts/$bankAccountId"
                  params={{ legalEntityId, bankAccountId: a.id }}
                >
                  <strong>{a.displayName}</strong>
                </Link>
                <small>{a.bankName || "—"}</small>
              </div>
              <Link
                to="/bank-transactions"
                search={{ entityId: legalEntityId, bankAccountId: a.id, page: 1 }}
                aria-label={"Transactions for " + a.iban}
              >
                <code>{a.iban}</code>
              </Link>
              <span>{a.currency}</span>
            </div>
          ))
        ) : (
          <p>No bank accounts.</p>
        )}
      </div>
    </>
  )
}
