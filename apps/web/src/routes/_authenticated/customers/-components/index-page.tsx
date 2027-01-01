import { IconPlus, IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"
import { lazy, Suspense } from "react"

import Loader from "@/components/loader"
import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"

import type { CustomerCreateValues } from "./customer-form-dialog"

import { PAGE_SIZE } from "../-data/index-data"
import "./customer-list.css"
import { SearchBox, Pages } from "./customer-controls"

const CustomerFormDialog = lazy(async () => ({ default: (await import("./customer-form-dialog")).CustomerFormDialog }))

type CustomerListData = {
  items: {
    id: string
    name: string
    phoneNumber: string | null
    createdAt: Date | string
  }[]
  totalCount: number
}

type CustomersPageProps = {
  page: number
  searchValue: string
  data: CustomerListData | undefined
  createCustomerPending: boolean
  onCreateCustomer: (values: CustomerCreateValues) => void
  open: boolean
  onOpen: (open: boolean) => void
  error?: string
  onSearchChange: (search: string) => void
  onPageChange: (page: number) => void
}

export function CustomersPage({
  page,
  data,
  open,
  onOpen,
  error,
  searchValue,
  onSearchChange,
  onPageChange,
  createCustomerPending,
  onCreateCustomer,
}: CustomersPageProps) {
  const count = data?.totalCount ?? 0
  return (
    <div className="customerList">
      <div className="pageHeading directoryBar">
        <h1>
          Customers <span>{count.toLocaleString("en-GB")}</span>
        </h1>
        <SearchBox
          resource="customers"
          placeholder="Search by name or phone"
          value={searchValue}
          change={onSearchChange}
        />
        <Button className="primary" onClick={() => onOpen(true)}>
          <IconPlus size={16} />
          New customer
        </Button>
      </div>
      {count ? (
        <table className="customerTable" aria-label="Customer directory">
          <thead>
            <tr>
              <th scope="col">Customer</th>
              <th scope="col">Phone</th>
              <th scope="col">Joined</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((c) => (
              <tr key={c.id} {...clickableRow} data-return-row={c.id}>
                <th scope="row">
                  <Link data-row-action="" to="/customers/$customerId/appointments" params={{ customerId: c.id }}>
                    {c.name}
                    <IconChevronRight aria-hidden size={15} />
                  </Link>
                </th>
                <td>{c.phoneNumber ? <a href={"tel:" + c.phoneNumber}>{c.phoneNumber}</a> : "—"}</td>
                <td>{dayjs(c.createdAt).format("D MMM YYYY")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState>
          {searchValue.trim() ? "No customers match your search." : "No customers yet."}
          {searchValue && <Button onClick={() => onSearchChange("")}>Clear search</Button>}
        </EmptyState>
      )}
      <Pages page={page} count={count} size={PAGE_SIZE} change={onPageChange} />
      {open && (
        <Suspense fallback={<Loader />}>
          <CustomerFormDialog
            pending={createCustomerPending}
            error={error}
            close={() => onOpen(false)}
            save={onCreateCustomer}
          />
        </Suspense>
      )}
    </div>
  )
}
