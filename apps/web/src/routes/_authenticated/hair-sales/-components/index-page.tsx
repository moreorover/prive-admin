import { IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"

import Loader from "@/components/loader"
import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { formatMinor } from "@/lib/currency"

import { PAGE_SIZE } from "../-data/index-data"
import { Pages } from "../../customers/-components/customer-controls"
import { SaleFilters, type Filters } from "./sale-filters"

type HairSale = {
  id: string
  appointmentId?: string | null
  soldAt: string | Date
  weightInGrams: number
  soldFor: number
  profit: number
  pricePerGram: number
  appointment?: { startsAt: string | Date } | null
  client?: { id: string; name: string } | null
  hairOrder?: { id: string; uid: number } | null
}

const values = [
  ["weightInGrams", "Weight"],
  ["pricePerGram", "Per gram"],
  ["soldFor", "Sold for"],
  ["profit", "Profit"],
] as const

type Props = Filters & {
  page: number
  data?: { items: HairSale[]; totalCount: number }
  isLoading: boolean
  onReset: () => void
}
export function HairSalesPage({ page, data, isLoading, onReset, ...filters }: Props) {
  const count = data?.totalCount ?? 0
  const filtered = !!(filters.month || filters.source !== "all" || filters.searchValue)
  return (
    <div className="sales salesList">
      <div className="pageHeading salesBar">
        <h1>
          Hair sales <span>{count}</span>
        </h1>
        {filtered && <Button onClick={onReset}>Clear filters</Button>}
      </div>
      <SaleFilters {...filters} />
      {isLoading ? (
        <Loader label="Loading hair sales…" />
      ) : data?.items.length ? (
        <table className="salesLedger" aria-label="Hair sales">
          <thead>
            <tr>
              <th scope="col">Sold on</th>
              <th scope="col">Client</th>
              <th scope="col">Order</th>
              {values.map(([key, label]) => (
                <th key={key} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.items.map((sale) => {
              const date = dayjs(sale.soldAt).format("D MMM YYYY")
              return (
                <tr key={sale.id} {...clickableRow} data-return-row={sale.id}>
                  <th scope="row">
                    <Link
                      data-row-action=""
                      className="openSale"
                      to="/hair-sales/$hairSaleId"
                      params={{ hairSaleId: sale.id }}
                      search={true}
                      aria-label={[
                        "View sale",
                        sale.client?.name,
                        sale.hairOrder && "order #" + sale.hairOrder.uid,
                        date,
                        formatMinor(sale.soldFor, "EUR"),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    >
                      {date}
                      <IconChevronRight aria-hidden size={15} />
                    </Link>
                    <small>{sale.appointmentId ? "Appointment" : "Individual"}</small>
                  </th>
                  <td className="salesClient">
                    {sale.client ? (
                      <Link to="/customers/$customerId/appointments" params={{ customerId: sale.client.id }}>
                        {sale.client.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="salesOrder">
                    {sale.hairOrder ? (
                      <Link
                        to="/hair-orders/$hairOrderId"
                        params={{ hairOrderId: sale.hairOrder.id }}
                        aria-label={"Order #" + sale.hairOrder.uid}
                      >
                        #{sale.hairOrder.uid}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  {values.map(([key, label]) => (
                    <td key={key} className={key} data-loss={key === "profit" && sale.profit < 0}>
                      <small>{label}</small>
                      {key === "weightInGrams" ? sale.weightInGrams + " g" : formatMinor(sale[key], "EUR")}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : (
        <EmptyState>{filtered ? "No hair sales match these filters." : "No hair sales yet."}</EmptyState>
      )}
      <Pages count={count} page={page} size={PAGE_SIZE} change={(next) => filters.onSearchChange({ page: next })} />
    </div>
  )
}
