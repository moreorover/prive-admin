import type { ComponentProps } from "react"

import { Button, Card, Container, Group, Stack, Text, Title } from "@mantine/core"
import { IconCash, IconClock, IconPencil, IconPlus, IconUser } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { useMemo, useState } from "react"

import { BreadcrumbItem } from "@/components/breadcrumbs"
import { ClientDate } from "@/components/client-date"
import { CreateHairAssignedDialog } from "@/components/hair-assigned/create-hair-assigned-dialog"
import { DeleteHairAssignedDialog } from "@/components/hair-assigned/delete-hair-assigned-dialog"
import { EditHairAssignedDialog } from "@/components/hair-assigned/edit-hair-assigned-dialog"
import { HairAssignedTable, type HairAssignedRow } from "@/components/hair-assigned/hair-assigned-table"
import { PageHeader } from "@/components/page-header"
import { CreateTransactionDialog } from "@/components/transactions/create-transaction-dialog"
import { DeleteTransactionDialog } from "@/components/transactions/delete-transaction-dialog"
import { EditTransactionDialog } from "@/components/transactions/edit-transaction-dialog"
import { TransactionsTable, type TransactionRow } from "@/components/transactions/transactions-table"
import { formatMinor, type Currency } from "@/lib/currency"
import { formatPageRange } from "@/lib/resource-pagination"

import type { AppointmentTotals } from "../../-data/appointment-finance-data"

import { APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE, useAppointmentDetailData } from "../-data/appointment-detail-data"
import { FinanceTotalsTable } from "../../-components/finance-totals-table"
import { ChangeMasterModal, EditAppointmentModal } from "./appointment-edit-modals"
import { AppointmentNotesCard } from "./appointment-notes-card"
import { AppointmentPeopleSection } from "./appointment-people-section"
import { PickPersonnelModal } from "./pick-personnel-modal"

type AppointmentDetailData = ReturnType<typeof useAppointmentDetailData>
type CustomersData = { items: { id: string; name: string }[] }

function AppointmentFinanceSection({
  txRows,
  totalsByCurrency,
  transactionsPage,
  transactionsTotalCount,
  transactionsTotalPages,
  showTransactionsPagination,
  canCreateFinance,
  canUpdateFinance,
  canDeleteFinance,
  onCreate,
  onEdit,
  onDelete,
  onPageChange,
}: {
  txRows: TransactionRow[]
  totalsByCurrency: Map<Currency, bigint>
  transactionsPage: number
  transactionsTotalCount: number
  transactionsTotalPages: number
  showTransactionsPagination: boolean
  canCreateFinance: boolean
  canUpdateFinance: boolean
  canDeleteFinance: boolean
  onCreate: () => void
  onEdit: (row: TransactionRow) => void
  onDelete: (row: TransactionRow) => void
  onPageChange: (page: number) => void
}) {
  return (
    <>
      <Card withBorder>
        <Title order={5}>
          <Group gap={6}>
            <IconCash size={14} />
            Transactions Summary
          </Group>
        </Title>
        {txRows.length === 0 ? (
          <Text size="sm" c="dimmed">
            No transactions yet.
          </Text>
        ) : (
          <Group align="flex-start" gap="xl" wrap="wrap">
            <Stack gap="md">
              {Array.from(totalsByCurrency, ([currency, amount]) => (
                <Stack key={currency} gap={2}>
                  <Text size="xs" c="dimmed" tt="uppercase">
                    {currency}
                  </Text>
                  <Text size="sm">
                    Current page total: <b>{formatMinor(amount, currency)}</b>
                  </Text>
                </Stack>
              ))}
            </Stack>
          </Group>
        )}
      </Card>
      <Card withBorder>
        <Group justify="space-between" mb="sm">
          <Stack gap={0}>
            <Title order={5}>Transactions</Title>
            <Text size="xs" c="dimmed">
              {formatPageRange({
                page: transactionsPage,
                pageSize: APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE,
                itemCount: txRows.length,
                totalCount: transactionsTotalCount,
              })}
            </Text>
          </Stack>
          {canCreateFinance && (
            <Button variant="subtle" size="xs" leftSection={<IconPlus size={12} />} onClick={onCreate}>
              New
            </Button>
          )}
        </Group>
        <TransactionsTable items={txRows}>
          <TransactionsTable.Customer />
          <TransactionsTable.Name />
          <TransactionsTable.Amount />
          {(canUpdateFinance || canDeleteFinance) && (
            <TransactionsTable.Actions
              onEdit={canUpdateFinance ? onEdit : undefined}
              onDelete={canDeleteFinance ? onDelete : undefined}
            />
          )}
          {showTransactionsPagination && (
            <TransactionsTable.Pagination
              page={transactionsPage}
              pageSize={APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE}
              itemCount={txRows.length}
              totalCount={transactionsTotalCount}
              onChange={onPageChange}
              label={`Page ${Math.min(transactionsPage, transactionsTotalPages)} of ${transactionsTotalPages}`}
            />
          )}
        </TransactionsTable>
      </Card>
    </>
  )
}

function AppointmentSalesSection({
  hairAssigned,
  hairAssignedPage,
  hairAssignedTotalCount,
  hairAssignedTotalPages,
  showHairAssignedPagination,
  canCreateSales,
  canUpdateSales,
  canDeleteSales,
  onCreate,
  onEdit,
  onDelete,
  onPageChange,
}: {
  hairAssigned: HairAssignedRow[]
  hairAssignedPage: number
  hairAssignedTotalCount: number
  hairAssignedTotalPages: number
  showHairAssignedPagination: boolean
  canCreateSales: boolean
  canUpdateSales: boolean
  canDeleteSales: boolean
  onCreate: () => void
  onEdit: (row: HairAssignedRow) => void
  onDelete: (row: HairAssignedRow) => void
  onPageChange: (page: number) => void
}) {
  return (
    <Card withBorder>
      <Group justify="space-between" mb="sm">
        <Stack gap={0}>
          <Title order={5}>Hair Assigned</Title>
          <Text size="xs" c="dimmed">
            {formatPageRange({
              page: hairAssignedPage,
              pageSize: APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE,
              itemCount: hairAssigned.length,
              totalCount: hairAssignedTotalCount,
            })}
          </Text>
        </Stack>
        {canCreateSales && (
          <Button variant="subtle" size="xs" leftSection={<IconPlus size={12} />} onClick={onCreate}>
            Add
          </Button>
        )}
      </Group>
      <HairAssignedTable items={hairAssigned}>
        <HairAssignedTable.Client />
        <HairAssignedTable.HairOrder />
        <HairAssignedTable.SoldAt />
        <HairAssignedTable.Weight />
        <HairAssignedTable.SoldFor />
        <HairAssignedTable.Profit />
        <HairAssignedTable.PricePerGram />
        {(canUpdateSales || canDeleteSales) && (
          <HairAssignedTable.Actions
            onEdit={canUpdateSales ? onEdit : undefined}
            onDelete={canDeleteSales ? onDelete : undefined}
          />
        )}
        {showHairAssignedPagination && (
          <HairAssignedTable.Pagination
            page={hairAssignedPage}
            pageSize={APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE}
            itemCount={hairAssigned.length}
            totalCount={hairAssignedTotalCount}
            onChange={onPageChange}
            label={`Page ${Math.min(hairAssignedPage, hairAssignedTotalPages)} of ${hairAssignedTotalPages}`}
          />
        )}
      </HairAssignedTable>
    </Card>
  )
}

export function AppointmentDetailPage({
  appointmentId,
  financeTotals,
  detailData,
  canReadFinance = true,
  canReadSales = true,
  canCreateFinance = true,
  canUpdateFinance = true,
  canDeleteFinance = true,
  canCreateSales = true,
  canUpdateSales = true,
  canDeleteSales = true,
  canUpdateAppointment = true,
  canCreateNote = false,
  createNotePending = false,
  transactionsPage,
  hairAssignedPage,
  createOpen,
  pickPersonnelOpen,
  changeMasterOpen,
  pickPersonnelSearch,
  pickPersonnelCustomersData,
  masterCustomersData,
  onTransactionsPageChange,
  onHairAssignedPageChange,
  onCreateOpenChange,
  onPickPersonnelOpenChange,
  onChangeMasterOpenChange,
  onMasterSearchChange,
  onPickPersonnelSearchChange,
  createHairAssignedPending,
  updateHairAssignedPending,
  deleteHairAssignedPending,
  createTransactionPending,
  updateTransactionPending,
  deleteTransactionPending,
  updateAppointmentPending,
  linkPersonnelPending,
  onCreateHairAssigned,
  onUpdateHairAssigned,
  onDeleteHairAssigned,
  onCreateTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onUpdateAppointment,
  onUpdateMaster,
  onLinkPersonnel,
  onCreateNote = async () => undefined,
}: {
  appointmentId: string
  financeTotals?: AppointmentTotals
  detailData: AppointmentDetailData
  canReadFinance?: boolean
  canReadSales?: boolean
  canCreateFinance?: boolean
  canUpdateFinance?: boolean
  canDeleteFinance?: boolean
  canCreateSales?: boolean
  canUpdateSales?: boolean
  canDeleteSales?: boolean
  canUpdateAppointment?: boolean
  canCreateNote?: boolean
  createNotePending?: boolean
  transactionsPage: number
  hairAssignedPage: number
  createOpen: boolean
  pickPersonnelOpen: boolean
  changeMasterOpen: boolean
  pickPersonnelSearch: string
  pickPersonnelCustomersData: CustomersData | undefined
  masterCustomersData: CustomersData | undefined
  onTransactionsPageChange: (page: number) => void
  onHairAssignedPageChange: (page: number) => void
  onCreateOpenChange: (open: boolean) => void
  onPickPersonnelOpenChange: (open: boolean) => void
  onChangeMasterOpenChange: (open: boolean) => void
  onMasterSearchChange: (search: string) => void
  onPickPersonnelSearchChange: (search: string) => void
  createHairAssignedPending: boolean
  updateHairAssignedPending: boolean
  deleteHairAssignedPending: boolean
  createTransactionPending: boolean
  updateTransactionPending: boolean
  deleteTransactionPending: boolean
  updateAppointmentPending: boolean
  linkPersonnelPending: boolean
  onCreateHairAssigned: ComponentProps<typeof CreateHairAssignedDialog>["onCreate"]
  onUpdateHairAssigned: ComponentProps<typeof EditHairAssignedDialog>["onUpdate"]
  onDeleteHairAssigned: (id: string) => void
  onCreateTransaction: ComponentProps<typeof CreateTransactionDialog>["onCreate"]
  onUpdateTransaction: ComponentProps<typeof EditTransactionDialog>["onUpdate"]
  onDeleteTransaction: (id: string) => void
  onUpdateAppointment: (values: { id: string; name: string; startsAt: string }) => void
  onUpdateMaster: (values: { id: string; masterId: string }) => void
  onLinkPersonnel: (values: { appointmentId: string; personnelIds: string[] }) => void
  onCreateNote?: (values: { note: string }) => Promise<unknown>
}) {
  const [editItem, setEditItem] = useState<HairAssignedRow | null>(null)
  const [deleteItem, setDeleteItem] = useState<HairAssignedRow | null>(null)
  const [editAppointmentOpen, setEditAppointmentOpen] = useState(false)
  const [createTxOpen, setCreateTxOpen] = useState(false)
  const [createTxCustomerId, setCreateTxCustomerId] = useState<string | null>(null)
  const [editTxId, setEditTxId] = useState<string | null>(null)
  const [deleteTx, setDeleteTx] = useState<TransactionRow | null>(null)
  const {
    appointment,
    availableHairOrders,
    availableHairOrdersLoading,
    hairAssigned,
    hairAssignedTotalCount,
    hairAssignedTotalPages,
    showHairAssignedPagination,
    txRows,
    transactionsTotalCount,
    transactionsTotalPages,
    showTransactionsPagination,
    totalsByCurrency,
    txDefaultCurrency,
  } = detailData
  const editTx = txRows.find((row) => row.id === editTxId)
  const pickPersonnelCustomers = useMemo(
    () => pickPersonnelCustomersData?.items ?? [],
    [pickPersonnelCustomersData?.items],
  )
  const assignedPersonnelIds = useMemo(
    () => new Set(appointment?.personnel?.map((p) => p.personnelId) ?? []),
    [appointment?.personnel],
  )
  const availablePersonnel = useMemo(
    () => pickPersonnelCustomers.filter((customer) => !assignedPersonnelIds.has(customer.id)),
    [assignedPersonnelIds, pickPersonnelCustomers],
  )

  const masterCustomers = useMemo(() => masterCustomersData?.items ?? [], [masterCustomersData?.items])

  if (!appointment) {
    return (
      <Container size="xl">
        <Text c="dimmed">Appointment not found.</Text>
      </Container>
    )
  }

  const txCustomerId = createTxCustomerId ?? appointment.master.id
  const masterCustomerOptions = masterCustomers.map((c) => ({ value: c.id, label: c.name }))

  const openCreateTx = (customerId: string) => {
    setCreateTxCustomerId(customerId)
    setCreateTxOpen(true)
  }

  return (
    <Container size="xl">
      <BreadcrumbItem label={appointment.name} order={20} />
      <PageHeader
        title={appointment.name}
        description={
          <Group gap="md">
            <Group gap={4}>
              <IconClock size={12} />
              <Text size="sm" c="dimmed">
                <ClientDate date={appointment.startsAt} showTime />
              </Text>
            </Group>
            <Group gap={4}>
              <IconUser size={12} />
              <Text
                renderRoot={(props) => (
                  <Link to="/customers/$customerId" params={{ customerId: appointment.client.id }} {...props} />
                )}
                c="blue"
                size="sm"
              >
                {appointment.client.name}
              </Text>
            </Group>
          </Group>
        }
        actions={
          canUpdateAppointment ? (
            <Button size="sm" leftSection={<IconPencil size={14} />} onClick={() => setEditAppointmentOpen(true)}>
              Edit appointment
            </Button>
          ) : undefined
        }
      />
      <Stack>
        <AppointmentPeopleSection
          master={appointment.master}
          personnel={appointment.personnel ?? []}
          onChangeMaster={() => {
            onMasterSearchChange("")
            onChangeMasterOpenChange(true)
          }}
          onPickPersonnel={() => onPickPersonnelOpenChange(true)}
          onCreateTransaction={canCreateFinance ? openCreateTx : undefined}
          canUpdateAppointment={canUpdateAppointment}
        />

        {canReadFinance && financeTotals && (
          <Card withBorder>
            <Stack>
              <Title order={5}>Appointment finance</Title>
              <Text size="sm" c="dimmed">
                All signed transactions recorded for this appointment.
              </Text>
              <FinanceTotalsTable rows={financeTotals} />
            </Stack>
          </Card>
        )}

        {canReadFinance && (
          <AppointmentFinanceSection
            txRows={txRows}
            totalsByCurrency={totalsByCurrency}
            transactionsPage={transactionsPage}
            transactionsTotalCount={transactionsTotalCount}
            transactionsTotalPages={transactionsTotalPages}
            showTransactionsPagination={showTransactionsPagination}
            canCreateFinance={canCreateFinance}
            canUpdateFinance={canUpdateFinance}
            canDeleteFinance={canDeleteFinance}
            onCreate={() => openCreateTx(appointment.client.id)}
            onEdit={(row) => setEditTxId(row.id)}
            onDelete={setDeleteTx}
            onPageChange={onTransactionsPageChange}
          />
        )}

        {canReadSales && (
          <AppointmentSalesSection
            hairAssigned={hairAssigned}
            hairAssignedPage={hairAssignedPage}
            hairAssignedTotalCount={hairAssignedTotalCount}
            hairAssignedTotalPages={hairAssignedTotalPages}
            showHairAssignedPagination={showHairAssignedPagination}
            canCreateSales={canCreateSales}
            canUpdateSales={canUpdateSales}
            canDeleteSales={canDeleteSales}
            onCreate={() => onCreateOpenChange(true)}
            onEdit={setEditItem}
            onDelete={setDeleteItem}
            onPageChange={onHairAssignedPageChange}
          />
        )}

        <AppointmentNotesCard
          notes={appointment.notes ?? []}
          canCreate={canCreateNote}
          loading={createNotePending}
          onCreate={onCreateNote}
        />

        {canCreateSales && (
          <CreateHairAssignedDialog
            open={createOpen}
            onOpenChange={onCreateOpenChange}
            clientId={appointment.client.id}
            appointmentId={appointmentId}
            loading={createHairAssignedPending}
            onCreate={(values) => {
              onCreateHairAssigned(values)
              onCreateOpenChange(false)
            }}
            availableOrders={availableHairOrders}
            availableOrdersLoading={availableHairOrdersLoading}
          />
        )}
        {canUpdateSales && editItem && (
          <EditHairAssignedDialog
            open={!!editItem}
            onOpenChange={(open) => !open && setEditItem(null)}
            hairAssigned={editItem}
            loading={updateHairAssignedPending}
            onUpdate={(values) => {
              onUpdateHairAssigned(values)
              setEditItem(null)
            }}
          />
        )}
        {canDeleteSales && deleteItem && (
          <DeleteHairAssignedDialog
            open={!!deleteItem}
            onOpenChange={(open) => !open && setDeleteItem(null)}
            hairAssigned={deleteItem}
            loading={deleteHairAssignedPending}
            onDelete={(id) => {
              onDeleteHairAssigned(id)
              setDeleteItem(null)
            }}
          />
        )}
        {pickPersonnelOpen && (
          <PickPersonnelModal
            open={pickPersonnelOpen}
            onOpenChange={onPickPersonnelOpenChange}
            search={pickPersonnelSearch}
            personnel={availablePersonnel}
            loading={linkPersonnelPending}
            onSearchChange={onPickPersonnelSearchChange}
            onConfirm={(personnelIds) => onLinkPersonnel({ appointmentId, personnelIds })}
          />
        )}
        {editAppointmentOpen && (
          <EditAppointmentModal
            key={`${appointmentId}-${appointment.master.id}`}
            open={editAppointmentOpen}
            onOpenChange={setEditAppointmentOpen}
            currentName={appointment.name}
            currentStartsAt={appointment.startsAt}
            loading={updateAppointmentPending}
            onSubmit={(values) => {
              onUpdateAppointment({ id: appointmentId, ...values })
              setEditAppointmentOpen(false)
            }}
          />
        )}
        {changeMasterOpen && (
          <ChangeMasterModal
            key={`${appointmentId}-${appointment.master.id}`}
            open={changeMasterOpen}
            onOpenChange={onChangeMasterOpenChange}
            currentMasterId={appointment.master.id}
            masterOptions={masterCustomerOptions}
            currentMasterOption={{ value: appointment.master.id, label: appointment.master.name }}
            loading={updateAppointmentPending}
            onMasterSearchChange={onMasterSearchChange}
            onSubmit={(values) => {
              onUpdateMaster({ id: appointmentId, ...values })
              onMasterSearchChange("")
              onChangeMasterOpenChange(false)
            }}
          />
        )}
        {canCreateFinance && (
          <CreateTransactionDialog
            open={createTxOpen}
            onOpenChange={(open) => {
              setCreateTxOpen(open)
              if (!open) setCreateTxCustomerId(null)
            }}
            appointmentId={appointmentId}
            customerId={txCustomerId}
            defaultCurrency={txDefaultCurrency}
            loading={createTransactionPending}
            onCreate={(values) => {
              onCreateTransaction(values)
              setCreateTxOpen(false)
              setCreateTxCustomerId(null)
            }}
          />
        )}
        {canUpdateFinance && editTx && (
          <EditTransactionDialog
            open={!!editTx}
            onOpenChange={(open) => !open && setEditTxId(null)}
            key={editTx.id}
            transaction={editTx}
            loading={updateTransactionPending}
            onUpdate={(values) => {
              onUpdateTransaction(values)
              setEditTxId(null)
            }}
          />
        )}
        {canDeleteFinance && deleteTx && (
          <DeleteTransactionDialog
            open={!!deleteTx}
            onOpenChange={(open) => !open && setDeleteTx(null)}
            transaction={deleteTx}
            loading={deleteTransactionPending}
            onDelete={(id) => {
              onDeleteTransaction(id)
              setDeleteTx(null)
            }}
          />
        )}
      </Stack>
    </Container>
  )
}
