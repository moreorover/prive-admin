import { IconArrowLeft, IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import dayjs from "dayjs"

import { formatMinor } from "@/lib/currency"

import "./sale-detail.css"
import type { HairSalesSource } from "../-data/index-data"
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
  if (!sale) return <h1>Hair sale unavailable</h1>
  const metrics = [
    ["Weight", sale.weightInGrams + " g"],
    ["Sold for", formatMinor(sale.soldFor, "EUR")],
    ["Profit", formatMinor(sale.profit, "EUR")],
    ["Price per gram", formatMinor(sale.pricePerGram, "EUR")],
  ]
  return (
    <div className="sales">
      <Link className="backCustomers" to="/hair-sales" search={filters}>
        <IconArrowLeft size={15} />
        Hair sales
      </Link>
      <div className="title">
        <div>
          <div className="saleHeading">
            <h1>Hair sale</h1>
            <span className="saleSource" data-direct={!sale.appointmentId}>
              {sale.appointmentId ? "Appointment" : "Individual"}
            </span>
          </div>
          <div className="contact">
            <Link to="/customers/$customerId/appointments" params={{ customerId: sale.client.id }}>
              {sale.client.name}
            </Link>
            <span>Sold {dayjs(sale.soldAt).format("D MMM YYYY")}</span>
            <span>Created by {sale.createdBy?.name ?? "Unknown"}</span>
          </div>
        </div>
      </div>
      <dl className="metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={label === "Profit" && sale.profit < 0 ? "outflow" : undefined}>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="records saleLinks">
        <div className="detailLine">
          <h2>Sale links</h2>
        </div>
        <div className="detailLine">
          Hair order
          <Link to="/hair-orders/$hairOrderId" params={{ hairOrderId: sale.hairOrder.id }}>
            Order #{sale.hairOrder.uid}
            <IconChevronRight size={14} />
          </Link>
        </div>
        {sale.appointmentId ? (
          <div className="detailLine">
            Appointment
            <Link to="/appointments/$appointmentId" params={{ appointmentId: sale.appointmentId }}>
              {sale.appointment?.name || "View appointment"} ·{" "}
              {dayjs(sale.appointment?.startsAt ?? sale.soldAt).format("D MMM YYYY, HH:mm")}
              <IconChevronRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="detailLine">
            Direct sale
            <Link to="/customers/$customerId/hair-sales" params={{ customerId: sale.client.id }}>
              Customer’s hair sales
              <IconChevronRight size={14} />
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
