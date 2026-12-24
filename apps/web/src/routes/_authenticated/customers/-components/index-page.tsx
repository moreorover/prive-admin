import { IconPlus, IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"
import { lazy, Suspense } from "react"

import Loader from "@/components/loader"

import type { CustomerCreateValues } from "./customer-form-dialog"

import { PAGE_SIZE } from "../-data/index-data"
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
    <>
      <div className="title">
        <h1>Customers</h1>
        <Button className="primary" onClick={() => onOpen(true)}>
          <IconPlus size={16} />
          New customer
        </Button>
      </div>
      <div className="customerTools">
        <SearchBox resource="customers" value={searchValue} change={onSearchChange} />
        <span>
          {count} {count === 1 ? "customer" : "customers"}
        </span>
      </div>
      <div className="records">
        <div className="record headings">
          <span>Name</span>
          <span>Phone</span>
          <span>Created</span>
        </div>
        {data?.items.map((c) => (
          <Link className="record" key={c.id} to="/customers/$customerId/appointments" params={{ customerId: c.id }}>
            <strong>{c.name}</strong>
            <span>{c.phoneNumber || "—"}</span>
            <span>{dayjs(c.createdAt).format("D MMM YYYY")}</span>
            <IconChevronRight size={15} />
          </Link>
        ))}
        {!count && (
          <div className="empty">
            {searchValue.trim() ? "No customers match your search." : "No customers yet."}
            {searchValue && <Button onClick={() => onSearchChange("")}>Clear search</Button>}
          </div>
        )}
      </div>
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
    </>
  )
}
