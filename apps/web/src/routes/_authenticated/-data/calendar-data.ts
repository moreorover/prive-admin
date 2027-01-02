import { queryOptions } from "@tanstack/react-query"
import dayjs from "dayjs"

import { trpc, trpcClient } from "@/utils/trpc"

import { allPages } from "../../-data/desk"

export type ScheduleViewLevel = "month" | "week" | "day"
const CALENDAR_APPOINTMENTS_PAGE_SIZE = 100
const APPOINTMENT_OPTION_PAGE_SIZE = 100

function getVisibleDateRange(date: string, view: ScheduleViewLevel) {
  const current = dayjs(date)
  if (view === "day") {
    return {
      startDate: current.startOf("day").toISOString(),
      endDate: current.endOf("day").toISOString(),
    }
  }

  if (view === "week") {
    const start = current.startOf("day").subtract((current.day() + 6) % 7, "day")
    return {
      startDate: start.toISOString(),
      endDate: start.add(6, "day").endOf("day").toISOString(),
    }
  }

  return {
    startDate: current.startOf("month").toISOString(),
    endDate: current.endOf("month").toISOString(),
  }
}

export function calendarAppointmentsQueryOptions(date: string, view: ScheduleViewLevel, userId: string) {
  const range = getVisibleDateRange(date, view)
  return queryOptions({
    queryKey: [...trpc.appointments.list.queryKey(), "calendar", userId, range],
    queryFn: ({ signal }) =>
      allPages((page) =>
        trpcClient.appointments.list.query({ ...range, page, pageSize: CALENDAR_APPOINTMENTS_PAGE_SIZE }, { signal }),
      ),
    staleTime: 15000,
    retry: 1,
  })
}

export function appointmentCustomerOptionsQueryOptions(search: string) {
  return trpc.customers.list.queryOptions({
    page: 1,
    pageSize: APPOINTMENT_OPTION_PAGE_SIZE,
    search: search.trim() || undefined,
  })
}

export function appointmentSalonOptionsQueryOptions() {
  return trpc.salons.list.queryOptions({ page: 1, pageSize: APPOINTMENT_OPTION_PAGE_SIZE })
}
