import { z } from "zod/mini"

import { optionalPage } from "@/routes/-data/search"
import { trpc } from "@/utils/trpc"

import { salonsOptions } from "../../../../-data/desk"

export const PAGE_SIZE = 25

export type CustomerAppointmentRole = "Client" | "Master" | "Personnel"

export type CustomerAppointmentRoleRow = {
  client?: { id: string } | null
  master?: { id: string } | null
  personnel?: Array<{ personnelId: string }> | null
}

export function getCustomerAppointmentRole(
  appointment: CustomerAppointmentRoleRow,
  customerId: string,
): CustomerAppointmentRole | undefined {
  if (appointment.client?.id === customerId) return "Client"
  if (appointment.master?.id === customerId) return "Master"
  if (appointment.personnel?.some((person) => person.personnelId === customerId)) return "Personnel"
  return undefined
}

export const searchSchema = z.object({
  page: optionalPage,
  search: z.optional(z.string()),
})

export function appointmentsQueryOptions(customerId: string, page: number, search: string) {
  return trpc.customers.appointments.list.queryOptions({
    customerId,
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
  })
}

export { appointmentMasterOptionsQueryOptions } from "../../../appointments/-data/appointment-detail-data"

export function appointmentSalonOptionsQueryOptions() {
  return { ...salonsOptions, select: (items: { id: string; name: string }[]) => ({ items }) }
}
