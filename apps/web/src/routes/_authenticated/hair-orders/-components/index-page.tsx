import { IconCheck, IconChevronRight, IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import dayjs from "dayjs"

import { formatMinor } from "@/lib/currency"

import { pageSize, type OrderSearch } from "../-data/order-list"
import { Choice } from "../../../-components/desk-choice"
import { Pages } from "../../customers/-components/customer-controls"
import { OrderForm, type Customers, type OrderValues } from "./order-form"
import { statuses } from "./order-statuses"

type Row = {
  id: string
  uid: number
  customer: { name: string }
  status: string
  placedAt: string | null
  weightReceived: number
  weightUsed: number
  total: number
}
type Props = {
  search: OrderSearch
  onSearch: (value: OrderSearch) => void
  data?: { items: Row[]; totalCount: number }
  customers: Customers
  open: boolean
  onOpen: (open: boolean) => void
  pending: boolean
  error?: string
  onCreate: (values: OrderValues) => void
}
export function HairOrdersPage({ search, onSearch, data, customers, open, onOpen, pending, error, onCreate }: Props) {
  const options = [{ id: "all", name: "All statuses" }, ...statuses]
  const count = data?.totalCount ?? 0
  return (
    <div className="orders">
      <div className="title">
        <h1>Hair orders</h1>
        <Button className="primary" onClick={() => onOpen(true)}>
          <IconPlus size={16} />
          New order
        </Button>
      </div>
      <div className="orderTools">
        <Choice
          label="Order status"
          placeholder="All statuses"
          value={options.find((o) => o.id === (search.status ?? "all"))}
          options={options}
          change={(o) => onSearch({ ...search, page: 1, status: statuses.find((v) => v.id === o.id)?.id })}
        />
        <label>
          <Checkbox
            name="available"
            checked={!!search.available}
            onCheckedChange={(value) => onSearch({ ...search, page: 1, available: value === true || undefined })}
          >
            <CheckboxIndicator>
              <IconCheck size={14} />
            </CheckboxIndicator>
          </Checkbox>
          In stock only
        </label>
        <span>
          {count} {count === 1 ? "order" : "orders"}
        </span>
      </div>
      <div className="records">
        <div className="stockRow stockHead">
          <span>Order</span>
          <span>Customer</span>
          <span>Status</span>
          <span>Placed</span>
          <span>Received</span>
          <span>Remaining</span>
          <span>Total</span>
        </div>
        {data?.items.map((order) => (
          <Link className="stockRow" key={order.id} to="/hair-orders/$hairOrderId" params={{ hairOrderId: order.id }}>
            <b>#{order.uid}</b>
            <strong>{order.customer.name}</strong>
            <span className="orderState" data-complete={order.status === "COMPLETED"}>
              {order.status === "COMPLETED" ? "Completed" : "Pending"}
            </span>
            <span>{order.placedAt ? dayjs(order.placedAt).format("D MMM YYYY") : "—"}</span>
            <span>
              <small>Received</small>
              {order.weightReceived} g
            </span>
            <span>
              <small>Remaining</small>
              {order.weightReceived - order.weightUsed} g
            </span>
            <span>
              <small>Total</small>
              {formatMinor(order.total, "EUR")}
            </span>
            <IconChevronRight size={15} />
          </Link>
        ))}
        {!count && (
          <div className="empty">
            {search.available || search.status ? (
              <>
                <span>No orders match these filters.</span>
                <Button onClick={() => onSearch({})}>Clear filters</Button>
              </>
            ) : (
              "No hair orders yet."
            )}
          </div>
        )}
      </div>
      <Pages page={search.page ?? 1} change={(page) => onSearch({ ...search, page })} size={pageSize} count={count} />
      {open && (
        <OrderForm customers={customers} pending={pending} error={error} close={() => onOpen(false)} save={onCreate} />
      )}
    </div>
  )
}
