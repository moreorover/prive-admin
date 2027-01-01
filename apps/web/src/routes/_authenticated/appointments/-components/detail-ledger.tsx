import { IconPencil, IconTrash, IconPlus } from "@tabler/icons-react"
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
    <div>
      <article>
        <div className="detailLine">
          <h2>Transactions</h2>
          <Button
            aria-label={"New transaction for " + a.client.name}
            className="primary"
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
          d.txRows.map((row, i) => {
            const label = row.name || row.customer?.name || "Transaction"
            return (
              <div className="detailLine" key={row.id}>
                <div className="entry">
                  {row.customer && <CustomerLink customer={row.customer} />}{" "}
                  {row.name || !row.customer ? <strong>{label}</strong> : null}
                  {row.notes && <small className="note">{row.notes}</small>}
                </div>
                <strong className={row.amount < 0 ? "outflow" : "inflow"}>
                  {formatMinor(row.amount, row.currency)}
                </strong>
                <Actions
                  label={"transaction " + (i + 1) + " · " + label}
                  edit={() => onPanel({ kind: "editTx", row })}
                  remove={() => onPanel({ kind: "deleteTx", row })}
                />
              </div>
            )
          })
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
          d.hairAssigned.map((row, i) => (
            <div key={row.id} className="detailLine hairLine">
              <div className="entry">
                {row.hairOrder && <a href={"/hair-orders/" + row.hairOrder.id}>Order #{row.hairOrder.uid}</a>}
                {row.client && <CustomerLink customer={row.client} />}
                {row.soldAt && <small>{dayjs(row.soldAt).format("D MMM YYYY")}</small>}
                {(!row.weightInGrams || !row.soldFor) && (
                  <small className="outflow">Missing weight or sale price</small>
                )}
              </div>
              <div className="hairValues">
                {[
                  ["Weight", row.weightInGrams + " g"],
                  ["Sold for", formatMinor(row.soldFor, "EUR")],
                  ["Per gram", formatMinor(row.pricePerGram, "EUR")],
                  ["Profit", formatMinor(row.profit, "EUR")],
                ].map(([key, value]) => (
                  <div key={key}>
                    <small>{key}</small>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              <Actions
                label={"hair assignment " + (i + 1)}
                edit={() => onPanel({ kind: "editHair", row })}
                remove={() => onPanel({ kind: "deleteHair", row })}
              />
            </div>
          ))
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
