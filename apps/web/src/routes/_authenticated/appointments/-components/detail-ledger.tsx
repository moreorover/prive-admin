import { IconPencil, IconTrash, IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"

import Loader from "@/components/loader"
import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { formatMinor } from "@/lib/currency"

import type { DetailProps } from "./appointment-detail-page"

import { SaleAmountLink } from "../../-components/sale-amount-link"
import { appointmentParticipants } from "./appointment-participants"
import { CustomerLink } from "./appointment-people-section"

const hairMetrics = ["Weight", "Sold for", "Per gram", "Profit"]

function Actions({
  label,
  edit,
  remove,
  primary,
}: {
  primary?: boolean
  label: string
  edit: () => void
  remove: () => void
}) {
  return (
    <div className="rowActions">
      <Button data-row-action={primary ? "" : undefined} aria-label={"Edit " + label} onClick={edit}>
        <IconPencil size={15} />
      </Button>
      <Button aria-label={"Delete " + label} onClick={remove}>
        <IconTrash size={15} />
      </Button>
    </div>
  )
}
export function DetailLedger({ detailData: d, onPanel, financeTotals }: DetailProps) {
  const a = d.appointment
  if (!a) return null
  const participants = appointmentParticipants(a)
  const totals = financeTotals ?? Array.from(d.totalsByCurrency, ([currency, total]) => ({ currency, total }))
  return (
    <div className="visitLedger">
      <article>
        <div className="detailLine">
          <h2>Transactions</h2>
          <Button onClick={() => onPanel({ kind: "newTx" })}>
            <IconPlus size={15} />
            New transaction
          </Button>
        </div>
        {d.transactionsLoading ? (
          <Loader compact label="Loading transactions…" />
        ) : !d.txRows.length ? (
          <EmptyState compact>No transactions recorded.</EmptyState>
        ) : (
          <table aria-label="Transactions">
            <thead>
              <tr>
                <th>Participant</th>
                <th>Transaction</th>
                <th className="metric">Amount</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {d.txRows.map((row, i) => {
                const label = row.name || row.customer?.name || "Transaction"
                return (
                  <tr key={row.id} {...clickableRow} data-return-row={`transaction-${row.id}`}>
                    <td>
                      {row.customer ? (
                        <>
                          <CustomerLink appointmentId={a.id} customer={row.customer} />
                          <small>{participants.get(row.customer.id)?.role ?? "No longer assigned"}</small>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {row.name || "Transaction"}
                      {row.notes && <small className="note">{row.notes}</small>}
                    </td>
                    <td className="metric">
                      <strong className={row.amount < 0 ? "outflow" : "inflow"}>
                        {formatMinor(row.amount, row.currency)}
                      </strong>
                    </td>
                    <td>
                      <Actions
                        primary
                        label={"transaction " + (i + 1) + " · " + label}
                        edit={() => onPanel({ kind: "editTx", row })}
                        remove={() => onPanel({ kind: "deleteTx", row })}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        {totals.length > 0 && (
          <div className="detailLine net">
            Net total
            {totals.map(({ currency, total }) => (
              <b key={currency}>{formatMinor(total, currency)}</b>
            ))}
          </div>
        )}
      </article>
      <article>
        <div className="detailLine">
          <h2>Hair assigned</h2>
          <Button onClick={() => onPanel({ kind: "assign" })}>
            <IconPlus size={15} />
            Assign hair
          </Button>
        </div>
        {d.hairLoading ? (
          <Loader compact label="Loading assignments…" />
        ) : !d.hairAssigned.length ? (
          <EmptyState compact>No hair assigned.</EmptyState>
        ) : (
          <table aria-label="Hair assigned" className="visitHair">
            <thead>
              <tr>
                <th>Order</th>
                <th>Client</th>
                <th>Sold</th>
                {hairMetrics.map((label) => (
                  <th className="metric" key={label}>
                    {label}
                  </th>
                ))}
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {d.hairAssigned.map((row, i) => (
                <tr key={row.id} {...clickableRow} data-return-row={`sale-${row.id}`}>
                  <td>
                    {row.hairOrder ? (
                      <Link to="/hair-orders/$hairOrderId" params={{ hairOrderId: row.hairOrder.id }}>
                        Order #{row.hairOrder.uid}
                      </Link>
                    ) : (
                      "—"
                    )}
                    {(!row.weightInGrams || !row.soldFor) && (
                      <small className="outflow">Missing weight or sale price</small>
                    )}
                  </td>
                  <td>{row.client ? <CustomerLink appointmentId={a.id} customer={row.client} /> : "—"}</td>
                  <td>{row.soldAt ? dayjs(row.soldAt).format("D MMM YYYY") : "—"}</td>
                  {[
                    row.weightInGrams + " g",
                    <SaleAmountLink key={row.id} sale={row} />,
                    formatMinor(row.pricePerGram, "EUR"),
                    formatMinor(row.profit, "EUR"),
                  ].map((value, index) => (
                    <td key={hairMetrics[index]} className="metric" data-label={hairMetrics[index]}>
                      {value}
                    </td>
                  ))}
                  <td>
                    <Actions
                      label={"hair assignment " + (i + 1)}
                      edit={() => onPanel({ kind: "editHair", row })}
                      remove={() => onPanel({ kind: "deleteHair", row })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </article>
    </div>
  )
}
