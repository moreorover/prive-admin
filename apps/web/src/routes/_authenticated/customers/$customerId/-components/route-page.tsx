import { IconChevronDown, IconPencil, IconPhone } from "@tabler/icons-react"
import { Outlet, useLocation, Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu"
import { Tabs, TabsList, TabsTab, TabsPanel } from "@ui-sdk/react/tabs"
import dayjs from "dayjs"

import { LoadError } from "@/components/page-state"
import { CURRENCIES, formatMinor } from "@/lib/currency"
import { BackLink } from "@/routes/-components/back-link"

import { CustomerFormDialog } from "../../-components/customer-form-dialog"
import "./profile.css"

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
  fromAppointment,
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
  fromAppointment?: string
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

  if (!customer || !summary) return <LoadError>Customer unavailable.</LoadError>
  const sums = CURRENCIES.filter((c) => summary.transactionSumsMinor[c] !== 0).map((c) =>
    formatMinor(summary.transactionSumsMinor[c], c),
  )
  return (
    <div className="recordPage customerProfile">
      <div className="recordHeading profileBar">
        {fromAppointment ? (
          <BackLink fallback={<Link to="/appointments/$appointmentId" params={{ appointmentId: fromAppointment }} />}>
            Appointment
          </BackLink>
        ) : (
          <BackLink fallback={<Link to="/customers" />}>Customers</BackLink>
        )}
        <h1>{customer.name}</h1>
        <div className="customerActions">
          {onCreatePersonnel && !customer.personnel && (
            <Menu>
              <MenuTrigger disabled={createPersonnelPending}>
                Register staff <IconChevronDown size={14} />
              </MenuTrigger>
              <MenuContent sideOffset={4}>
                {(["master", "assistant"] as const).map((type) => (
                  <MenuItem
                    key={type}
                    value={type}
                    data-agent-confirm={`Register ${customer.name} as ${type}`}
                    onSelect={() => onCreatePersonnel(type)}
                  >
                    Register as {type}
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>
          )}
          <Button className="primary" onClick={() => onEditOpenChange(true)}>
            <IconPencil size={15} />
            Edit customer
          </Button>
        </div>
      </div>
      <div className="profileBody">
        <aside className="recordSummary" aria-label="Customer summary">
          <dl>
            <div>
              <dt>Contact</dt>
              <dd>
                {customer.phoneNumber ? (
                  <a href={"tel:" + customer.phoneNumber}>
                    <IconPhone size={15} />
                    {customer.phoneNumber}
                  </a>
                ) : (
                  <span>No phone number</span>
                )}
              </dd>
            </div>
            <div>
              <dt>Joined</dt>
              <dd> {dayjs(summary.customerCreatedAt).format("D MMM YYYY")}</dd>
            </div>
            {onCreatePersonnel && customer.personnel && (
              <div>
                <dt>Personnel</dt>
                <dd>
                  {customer.personnel.type} · {customer.personnel.active ? "Active" : "Inactive"}
                </dd>
              </div>
            )}

            <div>
              <dt>Appointments</dt>
              <dd>{summary.appointmentCount}</dd>
            </div>
            <div>
              <dt>Notes</dt>
              <dd>{summary.noteCount}</dd>
            </div>
            <div>
              <dt>Transactions</dt>
              <dd>{sums.length ? sums.map((sum) => <span key={sum}>{sum}</span>) : formatMinor(0, "EUR")}</dd>
            </div>

            <div>
              <dt>Hair weight</dt>
              <dd>{summary.hairAssignedWeightInGramsSum} g</dd>
            </div>
            <div>
              <dt>Sold for</dt>
              <dd>€{summary.hairAssignedSoldForSum.toFixed(2)}</dd>
            </div>
            <div>
              <dt>Profit</dt>
              <dd>€{summary.hairAssignedProfitSum.toFixed(2)}</dd>
            </div>
          </dl>
        </aside>
        <div className="customerHistory">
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
        </div>
      </div>
      {editOpen && (
        <CustomerFormDialog
          customer={customer}
          pending={updatePending}
          error={error}
          close={() => onEditOpenChange(false)}
          save={(values) => onUpdateCustomer({ id: customerId, ...values })}
        />
      )}
    </div>
  )
}
