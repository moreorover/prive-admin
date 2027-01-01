import { notifications } from "@prive-admin-tanstack/ui/notifications"
import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query"

import { trpc } from "@/utils/trpc"

import { type Draft, type weekOptions, saveBooking } from "../../-data/desk"

export function useSaveBookingAction(options: ReturnType<typeof weekOptions>, onSaved: () => void) {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: async (values: Draft) => {
      const latest = await cache.fetchQuery({ ...options, staleTime: 0 })
      return saveBooking(values, latest)
    },
    onSuccess: async () => {
      onSaved()
      await Promise.all([
        cache.invalidateQueries({ queryKey: trpc.appointments.list.queryKey() }),
        cache.invalidateQueries({ queryKey: trpc.appointments.get.queryKey() }),
        cache.invalidateQueries({ queryKey: trpc.hairAssigned.get.queryKey() }),
        cache.invalidateQueries({ queryKey: trpc.customers.appointments.list.queryKey() }),
        cache.invalidateQueries({ queryKey: trpc.customers.summary.queryKey() }),
      ])
    },
  })
}

type QueryInvalidation = { queryKey: QueryKey }

export function useCreateAppointmentAction({
  invalidateKeys = [],
  onCreated,
}: {
  invalidateKeys?: QueryInvalidation[]
  onCreated?: (created: { id?: string } | null | undefined) => void
}) {
  const queryClient = useQueryClient()
  const defaultAppointmentsListQueryOptions = trpc.appointments.list.queryOptions({ page: 1, pageSize: 100 })

  return useMutation({
    ...trpc.appointments.create.mutationOptions(),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: defaultAppointmentsListQueryOptions.queryKey })
      for (const key of invalidateKeys) queryClient.invalidateQueries(key)
      notifications.show({ color: "green", message: "Appointment created" })
      onCreated?.(created)
    },
    onError: (error) => notifications.show({ color: "red", message: error.message }),
  })
}

export function useAppointmentPersonnelActions({
  appointmentId,
  onAppointmentUpdated,
  onPersonnelLinked,
}: {
  appointmentId: string
  onAppointmentUpdated?: () => void
  onPersonnelLinked?: () => void
}) {
  const queryClient = useQueryClient()
  const appointmentQueryKey = trpc.appointments.get.queryOptions({ id: appointmentId }).queryKey

  const updateAppointment = useMutation({
    ...trpc.appointments.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appointmentQueryKey })
      queryClient.invalidateQueries({ queryKey: trpc.customers.appointments.list.queryKey() })
      queryClient.invalidateQueries({ queryKey: trpc.customers.summary.queryKey() })
      queryClient.invalidateQueries({ queryKey: trpc.appointments.list.queryKey() })
      queryClient.invalidateQueries({ queryKey: trpc.hairAssigned.get.queryKey() })
      notifications.show({ color: "green", message: "Appointment updated." })
      onAppointmentUpdated?.()
    },
    onError: (error) => notifications.show({ color: "red", message: error.message }),
  })

  async function refreshAssignments() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: appointmentQueryKey }),
      queryClient.invalidateQueries({ queryKey: trpc.customers.appointments.list.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.customers.summary.queryKey() }),
    ])
  }
  const linkPersonnel = useMutation({
    ...trpc.appointments.linkPersonnel.mutationOptions(),
    onSuccess: async () => {
      await refreshAssignments()
      notifications.show({ color: "green", message: "Personnel added." })
      onPersonnelLinked?.()
    },
    onError: (error) => notifications.show({ color: "red", message: error.message }),
  })

  const unlinkPersonnel = useMutation({
    ...trpc.appointments.unlinkPersonnel.mutationOptions(),
    onSuccess: async () => {
      await refreshAssignments()
      notifications.show({ color: "green", message: "Personnel assignment removed. Transactions kept." })
    },
    onError: (error) => notifications.show({ color: "red", message: error.message }),
  })

  const personnelChanges = {
    isPending: linkPersonnel.isPending || unlinkPersonnel.isPending,
    error: linkPersonnel.error ?? unlinkPersonnel.error,
    reset: () => {
      linkPersonnel.reset()
      unlinkPersonnel.reset()
    },
  }
  return { updateAppointment, updateMaster: updateAppointment, linkPersonnel, unlinkPersonnel, personnelChanges }
}
