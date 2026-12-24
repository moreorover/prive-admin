import { IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"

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
    <div className="sales">
      <div className="title">
        <h1>Hair sales</h1>
        <span>
          {count} {count === 1 ? "sale" : "sales"}
        </span>
      </div>
      <SaleFilters {...filters} />
      <div className="records">
        <table aria-label="Hair sales">
          <thead>
            <tr>
              {["Client", "Source", "Order", "Date", "Weight", "Sold for", "Profit", "Details"].map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.items.map((sale) => (
              <tr key={sale.id}>
                <td>
                  {sale.client ? (
                    <Link to="/customers/$customerId/appointments" params={{ customerId: sale.client.id }}>
                      {sale.client.name}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <span className="saleSource" data-direct={!sale.appointmentId}>
                    {sale.appointmentId ? "Appointment" : "Individual"}
                  </span>
                </td>
                <td>
                  {sale.hairOrder ? (
                    <Link to="/hair-orders/$hairOrderId" params={{ hairOrderId: sale.hairOrder.id }}>
                      <small>Order </small>#{sale.hairOrder.uid}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td>{dayjs(sale.soldAt).format("D MMM YYYY")}</td>
                <td>
                  <small>Weight</small>
                  {sale.weightInGrams} g
                </td>
                <td>
                  <small>Sold for</small>
                  {formatMinor(sale.soldFor, "EUR")}
                </td>
                <td className={sale.profit < 0 ? "outflow" : "inflow"}>
                  <small>Profit</small>
                  {formatMinor(sale.profit, "EUR")}
                </td>
                <td>
                  <Link
                    className="saleView"
                    to="/hair-sales/$hairSaleId"
                    params={{ hairSaleId: sale.id }}
                    search={true}
                    aria-label={[
                      "View sale",
                      sale.client?.name,
                      sale.hairOrder && "order #" + sale.hairOrder.uid,
                      dayjs(sale.soldAt).format("D MMM YYYY"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  >
                    View
                    <IconChevronRight size={14} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!count && (
          <div className="empty">
            {isLoading ? "Loading sales…" : filtered ? "No hair sales match these filters." : "No hair sales yet."}
            {filtered && !isLoading && <Button onClick={onReset}>Clear filters</Button>}
          </div>
        )}
      </div>
      <Pages count={count} page={page} size={PAGE_SIZE} change={(next) => filters.onSearchChange({ page: next })} />
    </div>
  )
}
