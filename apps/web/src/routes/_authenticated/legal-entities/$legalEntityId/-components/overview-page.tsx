import type { AppRouter } from "@prive-admin-tanstack/api/routers"
import type { inferRouterOutputs } from "@trpc/server"

import { IconChevronLeft, IconChevronRight, IconChevronDown } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Accordion, AccordionItem, AccordionTrigger, AccordionHeader, AccordionPanel } from "@ui-sdk/react/accordion"
import {
  NumberInput,
  NumberInputGroup,
  NumberInputControl,
  NumberInputIncrement,
  NumberInputDecrement,
} from "@ui-sdk/react/number-input"
import dayjs from "dayjs"

import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { type Currency, formatMinor } from "@/lib/currency"

type Reports = inferRouterOutputs<AppRouter>["reports"]["bankAccountMonthlyBreakdown"]
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
function monthSearch(entityId: string, bankAccountId: string, year: number, month: number) {
  const first = dayjs(new Date(year, month - 1, 1))
  return {
    entityId,
    bankAccountId,
    from: first.format("YYYY-MM-DD"),
    to: first.endOf("month").format("YYYY-MM-DD"),
    page: 1,
  }
}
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
    <div className="entityOverview">
      <div className="entityBar">
        <h2>Annual overview</h2>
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
      {!bankAccounts.length ? (
        <EmptyState>No bank accounts.</EmptyState>
      ) : (
        <Accordion
          className="accountReports"
          aria-label="Monthly balances by account"
          key={legalEntityId}
          multiple
          defaultValue={[bankAccounts[0].bankAccountId]}
        >
          {bankAccounts.map((a) => {
            const money = (n: number) => formatMinor(n, a.currency as Currency)
            const balance = a.endingBalance
            return (
              <AccordionItem key={a.bankAccountId} data-return-row={a.bankAccountId} value={a.bankAccountId}>
                <AccordionHeader>
                  <AccordionTrigger>
                    <IconChevronDown aria-hidden size={16} />
                    <span className="accountName">
                      {a.displayName}
                      <code>{a.iban}</code>
                    </span>
                    <span className="accountBalance">
                      <small>Closing balance · {a.currency}</small>
                      <strong className={balance < 0 ? "outflow" : "inflow"}>{money(balance)}</strong>
                    </span>
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel>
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
                        <tr {...clickableRow} key={m.month} data-return-row={`${a.bankAccountId}-${m.month}`}>
                          <th scope="row">
                            <Link
                              data-row-action=""
                              to="/bank-transactions"
                              search={monthSearch(legalEntityId, a.bankAccountId, year, m.month)}
                              aria-label={`View ${a.displayName} transactions for ${months[m.month - 1]} ${year}`}
                            >
                              {months[m.month - 1]}
                            </Link>
                          </th>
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
                  <div className="reportLinks">
                    <Link
                      to="/legal-entities/$legalEntityId/bank-accounts/$bankAccountId"
                      params={{ legalEntityId, bankAccountId: a.bankAccountId }}
                    >
                      Account details
                    </Link>
                    <Link
                      to="/bank-transactions"
                      search={{ entityId: legalEntityId, bankAccountId: a.bankAccountId, page: 1 }}
                    >
                      Bank transactions
                    </Link>
                  </div>
                </AccordionPanel>
              </AccordionItem>
            )
          })}
        </Accordion>
      )}
      {!!bankAccounts.length && (
        <p className="balanceNote">Balances include internal transfers. In and out totals exclude them.</p>
      )}
    </div>
  )
}
