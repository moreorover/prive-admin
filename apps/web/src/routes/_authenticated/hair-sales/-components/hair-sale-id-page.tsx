import { IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import dayjs from "dayjs"

import { LoadError } from "@/components/page-state"
import { selectableRow } from "@/lib/clickable-row"
import { formatMinor } from "@/lib/currency"
import { BackLink } from "@/routes/-components/back-link"

import type { HairSalesSource } from "../-data/index-data"

import "./sale-detail.css"

type HairSaleDetail = {
  id: string
  appointmentId: string | null
  soldAt: string | Date
  createdAt: string | Date
  weightInGrams: number
  soldFor: number
  profit: number
  pricePerGram: number
  client: { id: string; name: string }
  createdBy?: { name: string | null } | null
  hairOrder: { id: string; uid: number }
  appointment?: { name?: string; startsAt: string | Date } | null
}

export function HairSaleDetailPage({
  sale,
  filters,
}: {
  sale?: HairSaleDetail
  filters: { source?: HairSalesSource; page?: number; month?: string; search?: string }
}) {
  const back = (
    <BackLink className="salesBack" fallback={<Link to="/hair-sales" search={filters} />}>
      Hair sales
    </BackLink>
  )
  if (!sale)
    return (
      <div className="recordPage saleDetail">
        <div className="recordHeading saleBar">
          {back}
          <LoadError>Hair sale unavailable.</LoadError>
        </div>
      </div>
    )
  const customer = { customerId: sale.client.id }
  const margin = sale.soldFor ? ((sale.profit / sale.soldFor) * 100).toFixed(1) + "%" : "—"
  return (
    <div className="recordPage saleDetail">
      <div className="recordHeading saleBar">
        {back}
        <div>
          <h1>Hair sale</h1>
          <span>{sale.appointmentId ? "Appointment" : "Individual"}</span>
        </div>
      </div>
      <div className="saleBody">
        <aside className="recordSummary" aria-label="Sale record">
          <div className="saleMeta">
            <h2>Client</h2>
            <Link
              data-return-row="party"
              className="saleParty"
              to="/customers/$customerId/appointments"
              params={customer}
            >
              {sale.client.name}
              <IconChevronRight size={15} />
            </Link>
            <span>Sold {dayjs(sale.soldAt).format("D MMM YYYY")}</span>
          </div>
          <div className="saleMeta">
            <h2>Recorded by</h2>
            <strong className="saleAuthor">{sale.createdBy?.name ?? "Unknown"}</strong>
            <span>{dayjs(sale.createdAt).format("D MMM YYYY, HH:mm")}</span>
          </div>
        </aside>
        <div className="saleBreakdown">
          <h2>Sale breakdown</h2>
          <dl>
            <div>
              <dt>Weight</dt>
              <dd>{sale.weightInGrams} g</dd>
            </div>
            <div>
              <dt>Price per gram</dt>
              <dd>{formatMinor(sale.pricePerGram, "EUR")}</dd>
            </div>
            <div>
              <dt>Sold for</dt>
              <dd>{formatMinor(sale.soldFor, "EUR")}</dd>
            </div>
            <div>
              <dt>Hair cost</dt>
              <dd>{formatMinor(sale.soldFor - sale.profit, "EUR")}</dd>
            </div>
            <div className="saleProfit" data-loss={sale.profit < 0}>
              <dt>Profit</dt>
              <dd>{formatMinor(sale.profit, "EUR")}</dd>
            </div>
            <div>
              <dt>Profit margin</dt>
              <dd>{margin}</dd>
            </div>
          </dl>
          <h2>Related records</h2>
          <Link
            {...selectableRow}
            className="saleRecord"
            data-return-row="order"
            to="/hair-orders/$hairOrderId"
            params={{ hairOrderId: sale.hairOrder.id }}
          >
            <span>Hair order</span>
            <strong>Order #{sale.hairOrder.uid}</strong>
            <IconChevronRight size={15} />
          </Link>
          {sale.appointmentId ? (
            <Link
              {...selectableRow}
              className="saleRecord"
              data-return-row="appointment"
              to="/appointments/$appointmentId"
              params={{ appointmentId: sale.appointmentId }}
            >
              <span>Appointment</span>
              <strong className="saleAppointment">
                {sale.appointment?.name || "View appointment"}
                {sale.appointment && <small>{dayjs(sale.appointment.startsAt).format("D MMM YYYY, HH:mm")}</small>}
              </strong>
              <IconChevronRight size={15} />
            </Link>
          ) : (
            <Link
              {...selectableRow}
              className="saleRecord"
              data-return-row="customer"
              to="/customers/$customerId/hair-sales"
              params={customer}
            >
              <span>Individual sale</span>
              <strong>Customer’s hair sales</strong>
              <IconChevronRight size={15} />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
