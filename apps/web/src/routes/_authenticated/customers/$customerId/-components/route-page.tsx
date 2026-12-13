import type { Permission } from "@prive-admin-tanstack/api/authorization"

import { Button, Card, Container, Group, Modal, SimpleGrid, Stack, Tabs, Text, TextInput, Title } from "@mantine/core"
import { useForm } from "@mantine/form"
import { IconPencil, IconPhone } from "@tabler/icons-react"
import { Outlet, useLocation } from "@tanstack/react-router"

import { BreadcrumbItem } from "@/components/breadcrumbs"
import { ClientDate } from "@/components/client-date"
import { PageHeader } from "@/components/page-header"
import { CURRENCIES, formatMinor } from "@/lib/currency"

type CustomerDetail = {
  id: string
  name: string
  phoneNumber: string | null
  personnel: { type: "master" | "assistant"; active: boolean } | null
}
type CustomerSummary = {
  appointmentCount: number
  transactionSumsMinor: Record<(typeof CURRENCIES)[number], number> | null
  hairAssignedProfitSum: number | null
  hairAssignedSoldForSum: number | null
  hairAssignedWeightInGramsSum: number | null
  noteCount: number
  customerCreatedAt: string | Date
}
type CustomerUpdateValues = { id: string; name: string; phoneNumber: string | null }

export function CustomerDetailPage({
  customerId,
  customer,
  summary,
  permissions,
  onCreatePersonnel,
  createPersonnelPending,
  editOpen,
  updatePending,
  onEditOpenChange,
  onUpdateCustomer,
  onTabChange,
}: {
  customerId: string
  customer: CustomerDetail | undefined
  summary: CustomerSummary | undefined
  permissions?: readonly Permission[]
  onCreatePersonnel?: (type: "master" | "assistant") => void
  createPersonnelPending: boolean
  editOpen: boolean
  updatePending: boolean
  onEditOpenChange: (open: boolean) => void
  onUpdateCustomer: (values: CustomerUpdateValues) => Promise<unknown>
  onTabChange: (activeTab: string, value: string | null) => void
}) {
  const location = useLocation()
  const canReadFinance = permissions?.includes("finance.read") ?? false
  const canReadSales = permissions?.includes("sales.read") ?? false
  const canDisplayFinance = canReadFinance && summary?.transactionSumsMinor !== null
  const canDisplaySales =
    canReadSales &&
    summary?.hairAssignedProfitSum !== null &&
    summary?.hairAssignedSoldForSum !== null &&
    summary?.hairAssignedWeightInGramsSum !== null

  const activeTab = location.pathname.endsWith("/notes")
    ? "notes"
    : location.pathname.endsWith("/hair-sales")
      ? "hair-sales"
      : "appointments"

  if (!customer || !summary) {
    return (
      <Container size="xl">
        <Text c="dimmed">Customer not found.</Text>
      </Container>
    )
  }

  const handleTabChange = (value: string | null) => {
    onTabChange(activeTab, value)
  }

  return (
    <Container size="xl">
      <BreadcrumbItem label={customer.name} to={`/customers/${customerId}/appointments`} order={20} />
      <PageHeader
        title={customer.name}
        description={
          customer.phoneNumber ? (
            <Group gap={4}>
              <IconPhone size={12} />
              <Text size="sm" c="dimmed">
                {customer.phoneNumber}
              </Text>
            </Group>
          ) : undefined
        }
        actions={
          <Button variant="default" leftSection={<IconPencil size={14} />} onClick={() => onEditOpenChange(true)}>
            Edit
          </Button>
        }
      />
      <Stack>
        {onCreatePersonnel && (
          <Group>
            {customer.personnel ? (
              <Text>
                Personnel profile · {customer.personnel.type} · {customer.personnel.active ? "Active" : "Inactive"}
              </Text>
            ) : (
              <>
                <Button variant="light" disabled={createPersonnelPending} onClick={() => onCreatePersonnel("master")}>
                  Register as master
                </Button>
                <Button
                  variant="light"
                  disabled={createPersonnelPending}
                  onClick={() => onCreatePersonnel("assistant")}
                >
                  Register as assistant
                </Button>
              </>
            )}
          </Group>
        )}
        <CustomerSummaryCards
          summary={summary}
          canDisplayFinance={canDisplayFinance}
          canDisplaySales={canDisplaySales}
        />
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tabs.List>
            <Tabs.Tab value="appointments">Appointments</Tabs.Tab>
            <Tabs.Tab value="notes">Notes</Tabs.Tab>
            <Tabs.Tab value="hair-sales">Hair Sales</Tabs.Tab>
          </Tabs.List>
        </Tabs>

        <Outlet />

        <EditCustomerDialog
          customer={customer}
          open={editOpen}
          onOpenChange={onEditOpenChange}
          loading={updatePending}
          onUpdate={onUpdateCustomer}
        />
      </Stack>
    </Container>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card withBorder padding="md">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Title order={4}>{value}</Title>
    </Card>
  )
}

function CustomerSummaryCards({
  summary,
  canDisplayFinance,
  canDisplaySales,
}: {
  summary: CustomerSummary
  canDisplayFinance: boolean
  canDisplaySales: boolean
}) {
  const transactionTotal = CURRENCIES.flatMap((currency) =>
    summary.transactionSumsMinor?.[currency] !== 0
      ? [formatMinor(summary.transactionSumsMinor?.[currency] ?? 0, currency)]
      : [],
  )

  return (
    <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }}>
      <StatCard label="Appointments" value={String(summary.appointmentCount)} />
      {canDisplayFinance && (
        <Card padding="md">
          <Text size="xs" c="dimmed">
            Transactions
          </Text>
          <Title order={4}>{transactionTotal.length > 0 ? transactionTotal.join(" · ") : formatMinor(0, "EUR")}</Title>
        </Card>
      )}
      {canDisplaySales && (
        <>
          <StatCard label="Hair profit" value={`€${(summary.hairAssignedProfitSum ?? 0).toFixed(2)}`} />
          <StatCard label="Hair sold for" value={`€${(summary.hairAssignedSoldForSum ?? 0).toFixed(2)}`} />
          <StatCard label="Hair weight" value={`${summary.hairAssignedWeightInGramsSum ?? 0}g`} />
        </>
      )}
      <StatCard label="Notes" value={String(summary.noteCount)} />
      <Card padding="md">
        <Text size="xs" c="dimmed">
          Joined
        </Text>
        <Title order={4}>
          <ClientDate date={summary.customerCreatedAt} />
        </Title>
      </Card>
    </SimpleGrid>
  )
}

function EditCustomerDialog({
  customer,
  open,
  onOpenChange,
  loading,
  onUpdate,
}: {
  customer: { id: string; name: string; phoneNumber: string | null }
  open: boolean
  onOpenChange: (open: boolean) => void
  loading: boolean
  onUpdate: (values: CustomerUpdateValues) => Promise<unknown>
}) {
  const form = useForm({
    initialValues: {
      name: customer.name,
      phoneNumber: customer.phoneNumber ?? "",
    },
  })

  const handleSubmit = async (values: { name: string; phoneNumber: string }) => {
    await onUpdate({
      id: customer.id,
      name: values.name,
      phoneNumber: values.phoneNumber || null,
    })
  }

  return (
    <Modal opened={open} onClose={() => onOpenChange(false)} title="Edit Customer">
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack>
          <TextInput label="Name" {...form.getInputProps("name")} />
          <TextInput label="Phone Number" placeholder="+1234567890" {...form.getInputProps("phoneNumber")} />
          <Button type="submit" loading={loading}>
            Save Changes
          </Button>
        </Stack>
      </form>
    </Modal>
  )
}
