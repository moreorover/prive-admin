import { IconPencil, IconTrash, IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"

import { formatMinor, type Currency } from "@/lib/currency"

import type { DetailProps } from "./appointment-detail-page"

import { CustomerLink } from "./appointment-people-section"

const hairMetrics = ["Weight", "Sold for", "Per gram", "Profit"]

function Actions({ label, edit, remove }: { label: string; edit: () => void; remove: () => void }) {
  return (
    <div className="rowActions">
      <Button aria-label={"Edit " + label} onClick={edit}>
        <IconPencil size={15} />
      </Button>
      <Button aria-label={"Delete " + label} onClick={remove}>
        <IconTrash size={15} />
      </Button>
    </div>
  )
}
function StatementTotals({
  rows,
  totals,
}: {
  rows: DetailProps["detailData"]["txRows"]
  totals: { currency: Currency; total: number | bigint }[]
}) {
  return (
    <div className="statementTotals">
      {totals.map(({ currency, total }) => {
        let incoming = BigInt(0)
        let outgoing = BigInt(0)
        for (const row of rows) {
          if (row.currency !== currency) continue
          if (row.amount < 0) outgoing += BigInt(row.amount)
          else incoming += BigInt(row.amount)
        }
        return (
          <dl key={currency} aria-label={currency + " transaction summary"}>
            <div>
              <dt>Money in</dt>
              <dd>{formatMinor(incoming, currency)}</dd>
            </div>
            <div>
              <dt>Money out</dt>
              <dd>{formatMinor(outgoing, currency)}</dd>
            </div>
            <div>
              <dt>Net total</dt>
              <dd>{formatMinor(total, currency)}</dd>
            </div>
          </dl>
        )
      })}
    </div>
  )
}

export function DetailLedger({
  detailData: d,
  onPanel,
  financeTotals,
  financial,
}: DetailProps & { financial: boolean }) {
  const a = d.appointment
  if (!a) return null
  const totals = financeTotals ?? Array.from(d.totalsByCurrency, ([currency, total]) => ({ currency, total }))
  return (
    <div className="visitLedger">
      <article>
        <div className="detailLine">
          <h2>Transactions</h2>
          <Button
            aria-label={"New transaction for " + a.client.name}
            onClick={() => onPanel({ kind: "newTx", customer: a.client })}
          >
            <IconPlus size={15} />
            New transaction
          </Button>
        </div>
        {d.transactionsLoading ? (
          <div className="detailLine">Loading transactions…</div>
        ) : !d.txRows.length ? (
          <div className="detailLine">No transactions recorded.</div>
        ) : (
          <table aria-label="Transactions">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Transaction</th>
                <th className="metric">Amount</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {d.txRows.map((row, i) => {
                const label = row.name || row.customer?.name || "Transaction"
                return (
                  <tr key={row.id}>
                    <td>{row.customer ? <CustomerLink customer={row.customer} /> : "—"}</td>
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
        {totals.length > 0 &&
          (financial ? (
            <StatementTotals rows={d.txRows} totals={totals} />
          ) : (
            <div className="detailLine net">
              Net total
              {totals.map(({ currency, total }) => (
                <b key={currency}>{formatMinor(total, currency)}</b>
              ))}
            </div>
          ))}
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
          <div className="detailLine">Loading assignments…</div>
        ) : !d.hairAssigned.length ? (
          <div className="detailLine">No hair assigned.</div>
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
                <tr key={row.id}>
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
                  <td>{row.client ? <CustomerLink customer={row.client} /> : "—"}</td>
                  <td>{row.soldAt ? dayjs(row.soldAt).format("D MMM YYYY") : "—"}</td>
                  {[
                    row.weightInGrams + " g",
                    formatMinor(row.soldFor, "EUR"),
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
