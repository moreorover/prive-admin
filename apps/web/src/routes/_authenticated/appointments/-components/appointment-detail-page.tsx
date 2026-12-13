import type { ComponentProps } from "react"

import { Button, Card, Container, Group, Stack, Text, Title } from "@mantine/core"
import { IconClock, IconPencil, IconPlus, IconUser } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { useMemo, useState } from "react"

import type { TransactionRow } from "@/components/transactions/transactions-table"
import type { Currency } from "@/lib/currency"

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
import { formatPageRange } from "@/lib/resource-pagination"

import type { AppointmentTotals } from "../../-data/appointment-finance-data"

import { APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE, useAppointmentDetailData } from "../-data/appointment-detail-data"
import { FinanceTotalsTable } from "../../-components/finance-totals-table"
import { ChangeMasterModal, EditAppointmentModal } from "./appointment-edit-modals"
import { FinanceSummaryCard, FinanceTransactionsCard } from "./appointment-finance-sections"
import { AppointmentNotesCard } from "./appointment-notes-card"
import { AppointmentPeopleSection } from "./appointment-people-section"
import { PickPersonnelModal } from "./pick-personnel-modal"

type AppointmentDetailData = ReturnType<typeof useAppointmentDetailData>
type CustomersData = { items: { id: string; name: string }[] }
type Appointment = NonNullable<AppointmentDetailData["appointment"]>

function AppointmentDialogs({
  appointmentId,
  appointment,
  availableHairOrders,
  availableHairOrdersLoading,
  availablePersonnel,
  masterCustomerOptions,
  createOpen,
  pickPersonnelOpen,
  changeMasterOpen,
  pickPersonnelSearch,
  editAppointmentOpen,
  createTxOpen,
  txCustomerId,
  editItem,
  deleteItem,
  editTx,
  deleteTx,
  canCreateSales,
  canUpdateSales,
  canDeleteSales,
  canCreateFinance,
  canUpdateFinance,
  canDeleteFinance,
  createHairAssignedPending,
  updateHairAssignedPending,
  deleteHairAssignedPending,
  linkPersonnelPending,
  updateAppointmentPending,
  createTransactionPending,
  updateTransactionPending,
  deleteTransactionPending,
  txDefaultCurrency,
  onCreateOpenChange,
  onPickPersonnelOpenChange,
  onChangeMasterOpenChange,
  onPickPersonnelSearchChange,
  onMasterSearchChange,
  onCreateHairAssigned,
  onUpdateHairAssigned,
  onDeleteHairAssigned,
  onLinkPersonnel,
  onUpdateAppointment,
  onUpdateMaster,
  onCreateTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  setEditItem,
  setDeleteItem,
  setEditAppointmentOpen,
  setCreateTxOpen,
  setCreateTxCustomerId,
  setEditTxId,
  setDeleteTx,
}: {
  appointmentId: string
  appointment: Appointment
  availableHairOrders: AppointmentDetailData["availableHairOrders"]
  availableHairOrdersLoading: boolean
  availablePersonnel: CustomersData["items"]
  masterCustomerOptions: { value: string; label: string }[]
  createOpen: boolean
  pickPersonnelOpen: boolean
  changeMasterOpen: boolean
  pickPersonnelSearch: string
  editAppointmentOpen: boolean
  createTxOpen: boolean
  txCustomerId: string
  editItem: HairAssignedRow | null
  deleteItem: HairAssignedRow | null
  editTx: TransactionRow | undefined
  deleteTx: TransactionRow | null
  canCreateSales: boolean
  canUpdateSales: boolean
  canDeleteSales: boolean
  canCreateFinance: boolean
  canUpdateFinance: boolean
  canDeleteFinance: boolean
  createHairAssignedPending: boolean
  updateHairAssignedPending: boolean
  deleteHairAssignedPending: boolean
  linkPersonnelPending: boolean
  updateAppointmentPending: boolean
  createTransactionPending: boolean
  updateTransactionPending: boolean
  deleteTransactionPending: boolean
  txDefaultCurrency: ComponentProps<typeof CreateTransactionDialog>["defaultCurrency"]
  onCreateOpenChange: (open: boolean) => void
  onPickPersonnelOpenChange: (open: boolean) => void
  onChangeMasterOpenChange: (open: boolean) => void
  onPickPersonnelSearchChange: (search: string) => void
  onMasterSearchChange: (search: string) => void
  onCreateHairAssigned: ComponentProps<typeof CreateHairAssignedDialog>["onCreate"]
  onUpdateHairAssigned: ComponentProps<typeof EditHairAssignedDialog>["onUpdate"]
  onDeleteHairAssigned: (id: string) => void
  onLinkPersonnel: (values: { appointmentId: string; personnelIds: string[] }) => void
  onUpdateAppointment: (values: { id: string; name: string; startsAt: string }) => void
  onUpdateMaster: (values: { id: string; masterId: string }) => void
  onCreateTransaction: ComponentProps<typeof CreateTransactionDialog>["onCreate"]
  onUpdateTransaction: ComponentProps<typeof EditTransactionDialog>["onUpdate"]
  onDeleteTransaction: (id: string) => void
  setEditItem: (value: HairAssignedRow | null) => void
  setDeleteItem: (value: HairAssignedRow | null) => void
  setEditAppointmentOpen: (value: boolean) => void
  setCreateTxOpen: (value: boolean) => void
  setCreateTxCustomerId: (value: string | null) => void
  setEditTxId: (value: string | null) => void
  setDeleteTx: (value: TransactionRow | null) => void
}) {
  return (
    <>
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
          open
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
          open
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
          open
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
          open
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
          open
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
          open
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
          open
          onOpenChange={(open) => !open && setDeleteTx(null)}
          transaction={deleteTx}
          loading={deleteTransactionPending}
          onDelete={(id) => {
            onDeleteTransaction(id)
            setDeleteTx(null)
          }}
        />
      )}
    </>
  )
}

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
      <FinanceSummaryCard txRows={txRows} totalsByCurrency={totalsByCurrency} />
      <FinanceTransactionsCard
        txRows={txRows}
        transactionsPage={transactionsPage}
        transactionsTotalCount={transactionsTotalCount}
        transactionsTotalPages={transactionsTotalPages}
        showTransactionsPagination={showTransactionsPagination}
        canCreateFinance={canCreateFinance}
        canUpdateFinance={canUpdateFinance}
        canDeleteFinance={canDeleteFinance}
        onCreate={onCreate}
        onEdit={onEdit}
        onDelete={onDelete}
        onPageChange={onPageChange}
      />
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

        <AppointmentDialogs
          appointmentId={appointmentId}
          appointment={appointment}
          availableHairOrders={availableHairOrders}
          availableHairOrdersLoading={availableHairOrdersLoading}
          availablePersonnel={availablePersonnel}
          masterCustomerOptions={masterCustomerOptions}
          createOpen={createOpen}
          pickPersonnelOpen={pickPersonnelOpen}
          changeMasterOpen={changeMasterOpen}
          pickPersonnelSearch={pickPersonnelSearch}
          editAppointmentOpen={editAppointmentOpen}
          createTxOpen={createTxOpen}
          txCustomerId={txCustomerId}
          editItem={editItem}
          deleteItem={deleteItem}
          editTx={editTx}
          deleteTx={deleteTx}
          canCreateSales={canCreateSales}
          canUpdateSales={canUpdateSales}
          canDeleteSales={canDeleteSales}
          canCreateFinance={canCreateFinance}
          canUpdateFinance={canUpdateFinance}
          canDeleteFinance={canDeleteFinance}
          updateHairAssignedPending={updateHairAssignedPending}
          deleteHairAssignedPending={deleteHairAssignedPending}
          createHairAssignedPending={createHairAssignedPending}
          linkPersonnelPending={linkPersonnelPending}
          updateAppointmentPending={updateAppointmentPending}
          createTransactionPending={createTransactionPending}
          updateTransactionPending={updateTransactionPending}
          deleteTransactionPending={deleteTransactionPending}
          txDefaultCurrency={txDefaultCurrency}
          onCreateOpenChange={onCreateOpenChange}
          onPickPersonnelOpenChange={onPickPersonnelOpenChange}
          onChangeMasterOpenChange={onChangeMasterOpenChange}
          onPickPersonnelSearchChange={onPickPersonnelSearchChange}
          onMasterSearchChange={onMasterSearchChange}
          onCreateHairAssigned={onCreateHairAssigned}
          onUpdateHairAssigned={onUpdateHairAssigned}
          onDeleteHairAssigned={onDeleteHairAssigned}
          onLinkPersonnel={onLinkPersonnel}
          onUpdateAppointment={onUpdateAppointment}
          onUpdateMaster={onUpdateMaster}
          onCreateTransaction={onCreateTransaction}
          onUpdateTransaction={onUpdateTransaction}
          onDeleteTransaction={onDeleteTransaction}
          setEditItem={setEditItem}
          setDeleteItem={setDeleteItem}
          setEditAppointmentOpen={setEditAppointmentOpen}
          setCreateTxOpen={setCreateTxOpen}
          setCreateTxCustomerId={setCreateTxCustomerId}
          setEditTxId={setEditTxId}
          setDeleteTx={setDeleteTx}
        />
      </Stack>
    </Container>
  )
}
