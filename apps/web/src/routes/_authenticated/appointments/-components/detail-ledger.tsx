import { IconPencil, IconTrash, IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  Pagination,
  PaginationList,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
} from "@ui-sdk/react/pagination"
import dayjs from "dayjs"

import { formatMinor } from "@/lib/currency"
import { formatPageRange } from "@/lib/resource-pagination"

import type { DetailProps } from "./appointment-detail-page"

import { APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE as pageSize } from "../-data/appointment-detail-data"
import { CustomerLink } from "./appointment-people-section"

const hairMetrics = ["Weight", "Sold for", "Per gram", "Profit"]

function Pages({
  label,
  page,
  total,
  count,
  change,
}: {
  label: string
  page: number
  total: number
  count: number
  change: (n: number) => void
}) {
  if (total <= pageSize) return null
  return (
    <footer className="detailLine">
      {formatPageRange({ page, pageSize, itemCount: count, totalCount: total })}
      <Pagination aria-label={label} page={page} pageCount={Math.ceil(total / pageSize)} onPageChange={change}>
        <PaginationList>
          <PaginationItem>
            <PaginationPrevious>Previous</PaginationPrevious>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext>Next</PaginationNext>
          </PaginationItem>
        </PaginationList>
      </Pagination>
    </footer>
  )
}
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
export function DetailLedger({
  detailData: d,
  onPanel,
  financeTotals,
  transactionsPage,
  hairAssignedPage,
  onTransactionsPageChange,
  onHairAssignedPageChange,
}: DetailProps) {
  const a = d.appointment
  if (!a) return null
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
        {d.totalsByCurrency.size > 0 && (
          <div className="detailLine subtotal">
            Page total{" "}
            {Array.from(d.totalsByCurrency, ([currency, value]) => (
              <b key={currency}>{formatMinor(value, currency)}</b>
            ))}
          </div>
        )}
        <Pages
          label="Transactions"
          page={transactionsPage}
          total={d.transactionsTotalCount}
          count={d.txRows.length}
          change={onTransactionsPageChange}
        />
        {financeTotals && (
          <div className="detailLine net">
            Net total
            {financeTotals.length ? (
              financeTotals.map((t) => <b key={t.currency}>{formatMinor(t.total, t.currency)}</b>)
            ) : (
              <b>—</b>
            )}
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
        <Pages
          label="Hair assignments"
          page={hairAssignedPage}
          total={d.hairAssignedTotalCount}
          count={d.hairAssigned.length}
          change={onHairAssignedPageChange}
        />
      </article>
    </div>
  )
}
