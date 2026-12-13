import type { Permission } from "@prive-admin-tanstack/api/authorization"

import { useDebouncedValue } from "@mantine/hooks"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import { trpc } from "@/utils/trpc"

import { useAppointmentPersonnelActions } from "../-actions/appointment-actions"
import { useHairAssignmentActions } from "../-actions/hair-assignment-actions"
import { appointmentFinanceQueryOptions } from "../-data/appointment-finance-data"
import { useAppointmentNoteActions } from "./-actions/appointment-note-actions"
import { useAppointmentTransactionActions } from "./-actions/appointment-transaction-actions"
import { AppointmentDetailPage } from "./-components/appointment-detail-page"
import {
  appointmentDetailQueryOptions,
  appointmentHairAssignedQueryOptions,
  appointmentTransactionsQueryOptions,
  appointmentPersonnelOptionsQueryOptions,
  appointmentMasterOptionsQueryOptions,
  useAppointmentDetailData,
} from "./-data/appointment-detail-data"

const searchDebounceMs = 300
export const Route = createFileRoute("/_authenticated/appointments/$appointmentId")({
  component: RouteComponent,
  loader: async ({ context, params }) => {
    const permissions = context.permissions ?? []
    const optionalQueries = [
      permissions.includes("finance.read") &&
        context.queryClient.ensureQueryData(appointmentFinanceQueryOptions(params.appointmentId, true)),
      permissions.includes("sales.read") &&
        context.queryClient.ensureQueryData(appointmentHairAssignedQueryOptions(params.appointmentId, 1)),
      permissions.includes("finance.read") &&
        context.queryClient.ensureQueryData(appointmentTransactionsQueryOptions(params.appointmentId, 1)),
    ].filter(Boolean)
    await Promise.all([
      context.queryClient.ensureQueryData(appointmentDetailQueryOptions(params.appointmentId)),
      context.queryClient.ensureQueryData(trpc.userSettings.get.queryOptions()),
      ...optionalQueries,
    ])
  },
})

function RouteComponent() {
  const { appointmentId } = Route.useParams()
  const { permissions } = Route.useRouteContext()
  const effectivePermissions = permissions ?? []
  const hasPermission = (permission: Permission) => effectivePermissions.includes(permission)
  const canReadFinance = hasPermission("finance.read")
  const canReadSales = hasPermission("sales.read")
  const canReadOrders = hasPermission("orders.read")
  const finance = useQuery(appointmentFinanceQueryOptions(appointmentId, canReadFinance))
  const [transactionsPage, setTransactionsPage] = useState(1)
  const [hairAssignedPage, setHairAssignedPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)
  const [pickPersonnelOpen, setPickPersonnelOpen] = useState(false)
  const [changeMasterOpen, setChangeMasterOpen] = useState(false)
  const [masterSearch, setMasterSearch] = useState("")
  const [pickPersonnelSearch, setPickPersonnelSearch] = useState("")
  const [debouncedMasterSearch] = useDebouncedValue(masterSearch, searchDebounceMs)
  const [debouncedPickPersonnelSearch] = useDebouncedValue(pickPersonnelSearch, searchDebounceMs)
  const detailData = useAppointmentDetailData({
    appointmentId,
    hairAssignedPage,
    transactionsPage,
    availableHairOrdersEnabled: createOpen,
    canReadSales,
    canReadFinance,
    canReadOrders,
  })
  const pickPersonnelCustomersData = useQuery({
    ...appointmentPersonnelOptionsQueryOptions(debouncedPickPersonnelSearch),
    enabled: pickPersonnelOpen,
  }).data
  const masterCustomersData = useQuery({
    ...appointmentMasterOptionsQueryOptions(debouncedMasterSearch),
    enabled: changeMasterOpen,
  }).data
  const { createHairAssigned, updateHairAssigned, deleteHairAssigned } = useHairAssignmentActions({
    invalidateKeys: [
      { queryKey: detailData.appointmentQueryOptions.queryKey },
      ...(detailData.appointment
        ? [{ queryKey: trpc.customers.summary.queryOptions({ id: detailData.appointment.client.id }).queryKey }]
        : []),
    ],
    selectedEditItem: null,
    selectedDeleteItem: null,
  })
  const { createTransaction, updateTransaction, deleteTransaction } = useAppointmentTransactionActions({
    appointment: detailData.appointment,
  })
  const { updateAppointment, linkPersonnel } = useAppointmentPersonnelActions({
    appointmentId,
    onPersonnelLinked: () => {
      setPickPersonnelOpen(false)
      setPickPersonnelSearch("")
    },
  })
  const { createNote } = useAppointmentNoteActions({ appointmentId })

  return (
    <AppointmentDetailPage
      financeTotals={canReadFinance ? finance.data?.totals : undefined}
      appointmentId={appointmentId}
      detailData={detailData}
      canReadFinance={canReadFinance}
      canReadSales={canReadSales}
      canCreateFinance={hasPermission("finance.create")}
      canUpdateFinance={hasPermission("finance.update")}
      canDeleteFinance={hasPermission("finance.delete")}
      canCreateSales={hasPermission("sales.create") && canReadOrders}
      canUpdateSales={hasPermission("sales.update")}
      canDeleteSales={hasPermission("sales.delete")}
      canUpdateAppointment={hasPermission("appointments.update")}
      canCreateNote={hasPermission("notes.create")}
      createNotePending={createNote.isPending}
      transactionsPage={transactionsPage}
      hairAssignedPage={hairAssignedPage}
      createOpen={createOpen}
      pickPersonnelOpen={pickPersonnelOpen}
      changeMasterOpen={changeMasterOpen}
      pickPersonnelSearch={pickPersonnelSearch}
      pickPersonnelCustomersData={pickPersonnelCustomersData}
      masterCustomersData={masterCustomersData}
      onTransactionsPageChange={setTransactionsPage}
      onHairAssignedPageChange={setHairAssignedPage}
      onCreateOpenChange={setCreateOpen}
      onPickPersonnelOpenChange={setPickPersonnelOpen}
      onChangeMasterOpenChange={setChangeMasterOpen}
      onMasterSearchChange={setMasterSearch}
      onPickPersonnelSearchChange={setPickPersonnelSearch}
      createHairAssignedPending={createHairAssigned.isPending}
      updateHairAssignedPending={updateHairAssigned.isPending}
      deleteHairAssignedPending={deleteHairAssigned.isPending}
      createTransactionPending={createTransaction.isPending}
      updateTransactionPending={updateTransaction.isPending}
      deleteTransactionPending={deleteTransaction.isPending}
      updateAppointmentPending={updateAppointment.isPending}
      linkPersonnelPending={linkPersonnel.isPending}
      onCreateHairAssigned={(values) => {
        createHairAssigned.mutate(values)
        setHairAssignedPage(1)
      }}
      onUpdateHairAssigned={(values) => updateHairAssigned.mutate(values)}
      onDeleteHairAssigned={(id) => {
        deleteHairAssigned.mutate({ id })
        setHairAssignedPage(1)
      }}
      onCreateTransaction={(values) => {
        createTransaction.mutate(values)
        setTransactionsPage(1)
      }}
      onUpdateTransaction={(values) => updateTransaction.mutate(values)}
      onDeleteTransaction={(id) => {
        deleteTransaction.mutate({ id })
        setTransactionsPage(1)
      }}
      onUpdateAppointment={(values) => updateAppointment.mutate(values)}
      onUpdateMaster={(values) => updateAppointment.mutate(values)}
      onLinkPersonnel={(values) => linkPersonnel.mutate(values)}
      onCreateNote={(values) =>
        createNote.mutateAsync({
          ...values,
          customerId: detailData.appointment?.client.id ?? "",
          appointmentId,
        })
      }
    />
  )
}
