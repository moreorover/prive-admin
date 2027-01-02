import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import dayjs from "dayjs"
import { useState } from "react"
import { useDebounce } from "use-debounce"

import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { useAppointmentPersonnelActions } from "../-actions/appointment-actions"
import { useHairAssignmentActions } from "../-actions/hair-assignment-actions"
import { appointmentFinanceQueryOptions } from "../-data/appointment-finance-data"
import { weekOptions } from "../../-data/desk"
import { useAppointmentTransactionActions } from "./-actions/appointment-transaction-actions"
import { AppointmentDetailPage, type DetailPanel } from "./-components/appointment-detail-page"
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
  remountDeps: ({ params }) => params.appointmentId,
  loader: async ({ context, params }) => {
    await Promise.all([
      context.isAdmin &&
        context.queryClient.ensureQueryData(appointmentFinanceQueryOptions(params.appointmentId, context.isAdmin)),
      context.queryClient.ensureQueryData(appointmentDetailQueryOptions(params.appointmentId)),
      context.queryClient.ensureQueryData(appointmentHairAssignedQueryOptions(params.appointmentId)),
      context.queryClient.ensureQueryData(appointmentTransactionsQueryOptions(params.appointmentId)),
      context.queryClient.ensureQueryData(trpc.userSettings.get.queryOptions()),
    ])
  },
})

function useAvailability(
  appointmentId: string,
  date: string,
  startsAt: string | Date | undefined,
  userId: string | undefined,
  enabled: boolean,
) {
  const day = date || dayjs(startsAt).format("YYYY-MM-DD")
  const availability = useQuery({
    ...weekOptions(day, userId ?? ""),
    enabled,
  })
  const otherVisits = availability.data?.filter((v) => v.id !== appointmentId && v.date === day) ?? []
  return { availability, otherVisits, day }
}

function RouteComponent() {
  const { appointmentId } = Route.useParams()
  const { isAdmin, session } = Route.useRouteContext()
  const finance = useQuery(appointmentFinanceQueryOptions(appointmentId, isAdmin))
  const [panel, setPanel] = useState<DetailPanel | null>(null)
  const createOpen = panel?.kind === "assign"
  const pickPersonnelOpen = panel?.kind === "people"
  const changeMasterOpen = panel?.kind === "master"
  const [masterSearch, setMasterSearch] = useState("")
  const [pickPersonnelSearch, setPickPersonnelSearch] = useState("")
  const [debouncedMasterSearch] = useDebounce(masterSearch, searchDebounceMs)
  const [debouncedPickPersonnelSearch] = useDebounce(pickPersonnelSearch, searchDebounceMs)
  const detailData = useAppointmentDetailData({
    appointmentId,
    availableHairOrdersEnabled: createOpen,
  })
  const [date, setDate] = useState("")
  const { availability, otherVisits, day } = useAvailability(
    appointmentId,
    date,
    detailData.appointment?.startsAt,
    session?.user.id,
    panel?.kind === "edit" || changeMasterOpen,
  )
  function changePanel(next: DetailPanel | null = null) {
    setMasterSearch("")
    setPickPersonnelSearch("")
    setDate("")
    setPanel(next)
  }
  const people = useQuery({
    ...appointmentPersonnelOptionsQueryOptions(debouncedPickPersonnelSearch),
    enabled: pickPersonnelOpen,
  })
  const masters = useQuery({
    ...appointmentMasterOptionsQueryOptions(debouncedMasterSearch),
    enabled: changeMasterOpen,
  })
  const { createHairAssigned, updateHairAssigned, deleteHairAssigned } = useHairAssignmentActions({
    invalidateKeys: [
      { queryKey: detailData.appointmentQueryOptions.queryKey },
      ...(detailData.appointment
        ? [{ queryKey: trpc.customers.summary.queryOptions({ id: detailData.appointment.client.id }).queryKey }]
        : []),
    ],
    selectedEditItem: panel?.kind === "editHair" ? panel.row : null,
    selectedDeleteItem: panel?.kind === "deleteHair" ? panel.row : null,
    onCreated: changePanel,
    onDeleted: changePanel,
    onUpdated: changePanel,
  })
  const { createTransaction, updateTransaction, deleteTransaction } = useAppointmentTransactionActions({
    appointment: detailData.appointment,
    onCreated: changePanel,
    onDeleted: changePanel,
    onUpdated: changePanel,
  })
  const { updateAppointment, linkPersonnel, unlinkPersonnel, personnelChanges } = useAppointmentPersonnelActions({
    appointmentId,
    onPersonnelLinked: changePanel,
    onAppointmentUpdated: changePanel,
  })

  const actions = {
    edit: updateAppointment,
    master: updateAppointment,
    people: personnelChanges,
    newTx: createTransaction,
    editTx: updateTransaction,
    deleteTx: deleteTransaction,
    assign: createHairAssigned,
    editHair: updateHairAssigned,
    deleteHair: deleteHairAssigned,
  }
  const active = panel ? actions[panel.kind] : null
  return (
    <PageData resource="appointment" queries={isAdmin ? [...detailData.pageQueries, finance] : detailData.pageQueries}>
      <AppointmentDetailPage
        financeTotals={isAdmin ? finance.data?.totals : undefined}
        availabilityMessage={
          availability.isError
            ? "Could not check availability. Close and reopen to retry."
            : availability.isLoading
              ? "Checking availability…"
              : undefined
        }
        busy={
          new Set(
            otherVisits
              .filter(
                (v) =>
                  v.master.id === detailData.appointment?.master.id &&
                  day + "T" + v.time !== dayjs(detailData.appointment?.startsAt).format("YYYY-MM-DDTHH:mm"),
              )
              .map((v) => v.time),
          )
        }
        onDateChange={setDate}
        conflicts={
          new Set(
            otherVisits
              .filter((v) => v.time === dayjs(detailData.appointment?.startsAt).format("HH:mm"))
              .map((v) => v.master.id),
          )
        }
        isAdmin={isAdmin}
        panel={panel}
        onPanel={(next) => {
          if (next) actions[next.kind].reset()
          changePanel(next)
        }}
        search={changeMasterOpen ? masterSearch : pickPersonnelSearch}
        onSearch={changeMasterOpen ? setMasterSearch : setPickPersonnelSearch}
        options={changeMasterOpen ? masters.data?.items : people.data?.items}
        optionsError={changeMasterOpen ? masters.isError : people.isError}
        pending={!!active?.isPending}
        error={active?.error?.message}
        detailData={detailData}
        onCreateHairAssigned={createHairAssigned.mutate}
        onUpdateHairAssigned={(values) => updateHairAssigned.mutate(values)}
        onDeleteHairAssigned={(id) => {
          deleteHairAssigned.mutate({ id })
        }}
        onCreateTransaction={createTransaction.mutate}
        onUpdateTransaction={(values) => updateTransaction.mutate(values)}
        onDeleteTransaction={(id) => {
          deleteTransaction.mutate({ id })
        }}
        onUpdateAppointment={(values) => updateAppointment.mutate(values)}
        onUpdateMaster={(values) => updateAppointment.mutate(values)}
        onLinkPersonnel={(values) => {
          unlinkPersonnel.reset()
          linkPersonnel.mutate(values)
        }}
        onRemovePersonnel={(personnelId) => {
          linkPersonnel.reset()
          unlinkPersonnel.mutate({ appointmentId, personnelId })
        }}
      />
    </PageData>
  )
}
