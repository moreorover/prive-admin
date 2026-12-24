import { IconChevronDown } from "@tabler/icons-react"
import { IconPencil, IconPhone, IconArrowLeft } from "@tabler/icons-react"
import { Outlet, useLocation, Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu"
import { Tabs, TabsList, TabsTab, TabsPanel } from "@ui-sdk/react/tabs"
import dayjs from "dayjs"

import { CURRENCIES, formatMinor } from "@/lib/currency"

import { CustomerFormDialog } from "../../-components/customer-form-dialog"
const views = [
  ["appointments", "Appointments"],
  ["notes", "Notes"],
  ["hair-sales", "Hair sales"],
] as const
type CustomerDetail = {
  id: string
  name: string
  phoneNumber: string | null
  personnel: { type: "master" | "assistant"; active: boolean } | null
}
type CustomerSummary = {
  appointmentCount: number
  transactionSumsMinor: Record<(typeof CURRENCIES)[number], number>
  hairAssignedProfitSum: number
  hairAssignedSoldForSum: number
  hairAssignedWeightInGramsSum: number
  noteCount: number
  customerCreatedAt: string | Date
}
type CustomerUpdateValues = { id: string; name: string; phoneNumber: string | null }

export function CustomerDetailPage({
  customerId,
  customer,
  summary,
  onCreatePersonnel,
  createPersonnelPending,
  editOpen,
  error,
  updatePending,
  onEditOpenChange,
  onUpdateCustomer,
  onTabChange,
}: {
  customerId: string
  customer: CustomerDetail | undefined
  summary: CustomerSummary | undefined
  onCreatePersonnel?: (type: "master" | "assistant") => void
  createPersonnelPending: boolean
  error?: string
  editOpen: boolean
  updatePending: boolean
  onEditOpenChange: (open: boolean) => void
  onUpdateCustomer: (values: CustomerUpdateValues) => void
  onTabChange: (activeTab: string, value: string | null) => void
}) {
  const location = useLocation()

  const activeTab = location.pathname.endsWith("/notes")
    ? "notes"
    : location.pathname.endsWith("/hair-sales")
      ? "hair-sales"
      : "appointments"

  if (!customer || !summary) return <h1>Customer unavailable</h1>
  const sums = CURRENCIES.filter((c) => summary.transactionSumsMinor[c] !== 0).map((c) =>
    formatMinor(summary.transactionSumsMinor[c], c),
  )
  const metrics = [
    ["Appointments", summary.appointmentCount],
    ["Transactions", sums.join(" · ") || formatMinor(0, "EUR")],
    ["Hair sold for", "€" + summary.hairAssignedSoldForSum.toFixed(2)],
    ["Hair profit", "€" + summary.hairAssignedProfitSum.toFixed(2)],
    ["Hair weight", summary.hairAssignedWeightInGramsSum + " g"],
    ["Notes", summary.noteCount],
  ]
  return (
    <>
      <Link className="backCustomers" to="/customers">
        <IconArrowLeft size={15} />
        Customers
      </Link>
      <div className="title">
        <div>
          <h1>{customer.name}</h1>
          <div className="contact">
            {customer.phoneNumber && (
              <a href={"tel:" + customer.phoneNumber}>
                <IconPhone size={14} />
                {customer.phoneNumber}
              </a>
            )}
            <span>Joined {dayjs(summary.customerCreatedAt).format("D MMM YYYY")}</span>
            {onCreatePersonnel && customer.personnel && (
              <span>
                Personnel · {customer.personnel.type} · {customer.personnel.active ? "Active" : "Inactive"}
              </span>
            )}
          </div>
        </div>
        <div className="profileActions">
          {onCreatePersonnel && !customer.personnel && (
            <Menu>
              <MenuTrigger disabled={createPersonnelPending}>
                Register staff <IconChevronDown size={14} />
              </MenuTrigger>
              <MenuContent sideOffset={4}>
                {(["master", "assistant"] as const).map((type) => (
                  <MenuItem key={type} value={type} onSelect={() => onCreatePersonnel(type)}>
                    Register as {type}
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>
          )}
          <Button onClick={() => onEditOpenChange(true)}>
            <IconPencil size={15} />
            Edit customer
          </Button>
        </div>
      </div>
      <dl className="metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Tabs value={activeTab} onValueChange={(value) => onTabChange(activeTab, value)}>
        <TabsList aria-label="Customer history">
          {views.map(([key, label]) => (
            <TabsTab key={key} value={key}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {views.map(([key]) => (
          <TabsPanel key={key} value={key}>
            {key === activeTab && <Outlet />}
          </TabsPanel>
        ))}
      </Tabs>
      {editOpen && (
        <CustomerFormDialog
          customer={customer}
          pending={updatePending}
          error={error}
          close={() => onEditOpenChange(false)}
          save={(values) => onUpdateCustomer({ id: customerId, ...values })}
        />
      )}
    </>
  )
}
