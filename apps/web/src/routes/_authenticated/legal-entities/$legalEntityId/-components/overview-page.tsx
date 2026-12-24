import type { AppRouter } from "@prive-admin-tanstack/api/routers"
import type { inferRouterOutputs } from "@trpc/server"

import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import {
  NumberInput,
  NumberInputGroup,
  NumberInputControl,
  NumberInputIncrement,
  NumberInputDecrement,
} from "@ui-sdk/react/number-input"

import { type Currency, formatMinor } from "@/lib/currency"

type Reports = inferRouterOutputs<AppRouter>["reports"]["bankAccountMonthlyBreakdown"]
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
export function OverviewTab({
  legalEntityId,
  year,
  currentYear,
  bankAccounts,
  onYearChange,
}: {
  legalEntityId: string
  year: number
  currentYear: number
  bankAccounts: Reports
  onYearChange: (year: number) => void
}) {
  return (
    <>
      <div className="entityBar">
        <h2>Year overview</h2>
        <NumberInput
          key={year}
          defaultValue={year}
          min={2000}
          max={3000}
          step={1}
          format={{ useGrouping: false, maximumFractionDigits: 0 }}
          onValueCommit={(v) => {
            const next = v ?? currentYear
            if (next !== year) onYearChange(next)
          }}
        >
          <NumberInputGroup>
            <NumberInputDecrement aria-label="Previous year">
              <IconChevronLeft size={15} />
            </NumberInputDecrement>
            <NumberInputControl aria-label="Year" />
            <NumberInputIncrement aria-label="Next year">
              <IconChevronRight size={15} />
            </NumberInputIncrement>
          </NumberInputGroup>
        </NumberInput>
      </div>
      {!bankAccounts.length && (
        <div className="records">
          <p>No bank accounts.</p>
        </div>
      )}
      <div className="accountReports">
        {bankAccounts.map((a) => {
          const money = (n: number) => formatMinor(n, a.currency as Currency)
          const balance = a.endingBalance
          return (
            <article key={a.bankAccountId} className="records">
              <div className="accountCaption">
                <div>
                  <Link
                    to="/legal-entities/$legalEntityId/bank-accounts/$bankAccountId"
                    params={{ legalEntityId, bankAccountId: a.bankAccountId }}
                  >
                    <strong>{a.displayName}</strong>
                  </Link>
                  <small>
                    {a.legalEntityName} · {a.iban}
                  </small>
                </div>
                <div>
                  <small>Balance · {a.currency}</small>
                  <strong className={balance < 0 ? "outflow" : "inflow"}>{money(balance)}</strong>
                </div>
              </div>
              <table aria-label={a.displayName + " · " + year}>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>In</th>
                    <th>Out</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {a.months.map((m) => (
                    <tr key={m.month}>
                      <th scope="row">{months[m.month - 1]}</th>
                      <td className={m.in > 0 ? "inflow" : undefined}>{money(m.in)}</td>
                      <td className={m.out > 0 ? "outflow" : undefined}>{money(m.out)}</td>
                      <td className={m.balance < 0 ? "outflow" : "inflow"}>{money(m.balance)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">Total</th>
                    <td>{money(a.totalIn)}</td>
                    <td>{money(a.totalOut)}</td>
                    <td>{money(balance)}</td>
                  </tr>
                </tfoot>
              </table>
            </article>
          )
        })}
      </div>
    </>
  )
}
