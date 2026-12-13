import { notifications } from "@mantine/notifications"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { trpc } from "@/utils/trpc"

export function useAppointmentNoteActions({ appointmentId }: { appointmentId: string }) {
  const queryClient = useQueryClient()
  const createNote = useMutation({
    ...trpc.notes.create.mutationOptions(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: trpc.appointments.get.queryKey({ id: appointmentId }) })
      notifications.show({ color: "green", message: "Note added" })
    },
    onError: (error) => notifications.show({ color: "red", message: error.message }),
  })
  return { createNote }
}
