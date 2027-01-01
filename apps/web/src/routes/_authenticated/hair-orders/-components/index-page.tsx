import { IconCheck, IconChevronRight, IconPlus } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { SegmentedControl, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
import dayjs from "dayjs"

import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { formatMinor } from "@/lib/currency"

import { pageSize, type OrderSearch } from "../-data/order-list"
import { Pages } from "../../customers/-components/customer-controls"
import { OrderForm, type Customers, type OrderValues } from "./order-form"
import { statuses } from "./order-statuses"
import { OrderStock, OrderState } from "./order-stock"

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
  const filtered = search.available || search.status
  const count = data?.totalCount ?? 0
  return (
    <div className="orders orderList">
      <div className="pageHeading orderBar">
        <h1>
          Hair orders <span>{count}</span>
        </h1>
        <Button className="primary" onClick={() => onOpen(true)}>
          <IconPlus size={16} />
          New order
        </Button>
      </div>
      <div className="orderTools">
        <SegmentedControl
          aria-label="Order status"
          value={search.status ?? "all"}
          onValueChange={(id) => onSearch({ ...search, page: 1, status: statuses.find((v) => v.id === id)?.id })}
        >
          <SegmentedControlItem value="all">All</SegmentedControlItem>
          {statuses.map((s) => (
            <SegmentedControlItem key={s.id} value={s.id}>
              {s.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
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
        {filtered && (
          <Button className="clearOrders" onClick={() => onSearch({})}>
            Clear filters
          </Button>
        )}
      </div>
      {count ? (
        <table className="orderTable" aria-label="Hair orders">
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">Customer</th>
              <th scope="col">Placed</th>
              <th scope="col">Status</th>
              <th scope="col">Remaining stock</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((order) => (
              <tr key={order.id} {...clickableRow} data-return-row={order.id}>
                <th scope="row">
                  <Link data-row-action="" to="/hair-orders/$hairOrderId" params={{ hairOrderId: order.id }}>
                    #{order.uid}
                    <IconChevronRight aria-hidden size={15} />
                  </Link>
                </th>
                <td>{order.customer.name}</td>
                <td>{order.placedAt ? dayjs(order.placedAt).format("D MMM YYYY") : "—"}</td>
                <td>
                  <OrderState status={order.status} />
                </td>
                <td>
                  <OrderStock order={order} />
                </td>
                <td>{formatMinor(order.total, "EUR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState>{filtered ? "No orders match these filters." : "No hair orders yet."}</EmptyState>
      )}
      <Pages page={search.page ?? 1} change={(page) => onSearch({ ...search, page })} size={pageSize} count={count} />
      {open && (
        <OrderForm customers={customers} pending={pending} error={error} close={() => onOpen(false)} save={onCreate} />
      )}
    </div>
  )
}
