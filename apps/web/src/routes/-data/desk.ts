import { queryOptions } from "@tanstack/react-query"
import dayjs from "dayjs"

import { trpc, trpcClient } from "@/utils/trpc"

export type Person = { id: string; name: string }
export type Visit = {
  id: string
  date: string
  time: string
  name: string
  client: Person
  master: Person
  salon: Person
}
export type Draft = {
  original?: Visit
  date: string
  time: string
  name: string
  client?: Person
  master?: Person
  salon?: Person
}

export async function allPages<T>(
  load: (page: number) => Promise<{ items: T[]; totalCount: number; pageSize: number }>,
) {
  const first = await load(1)
  const pages = [first.items]
  const last = Math.ceil(first.totalCount / first.pageSize)
  async function loadPages(page: number): Promise<void> {
    if (page > last) return
    const result = await load(page)
    pages[page - 1] = result.items
    return loadPages(page + 2)
  }
  await Promise.all([loadPages(2), loadPages(3)])
  return pages.flat()
}

export function weekOptions(date: string, userId: string) {
  const day = dayjs(date)
  const monday = day.startOf("day").subtract((day.day() + 6) % 7, "day")
  const range = { startDate: monday.toISOString(), endDate: monday.add(6, "day").endOf("day").toISOString() }
  return queryOptions({
    queryKey: [...trpc.appointments.list.queryKey(), "week", userId, range],
    queryFn: async ({ signal }): Promise<Visit[]> => {
      const rows = await allPages((page) =>
        trpcClient.appointments.list.query({ ...range, page, pageSize: 100 }, { signal }),
      )
      return rows.map(({ id, name, startsAt, client, master, salon }) => ({
        id,
        name,
        client,
        master,
        salon,
        date: dayjs(startsAt).format("YYYY-MM-DD"),
        time: dayjs(startsAt).format("HH:mm"),
      }))
    },
    staleTime: 15000,
    retry: 1,
  })
}

export const mastersOptions = queryOptions({
  queryKey: [...trpc.personnel.list.queryKey(), "active masters"],
  queryFn: async ({ signal }) =>
    (
      await allPages((page) =>
        trpcClient.personnel.list.query({ page, pageSize: 100, activeOnly: true, type: "master" }, { signal }),
      )
    ).map((row) => row.customer),
})
export const salonsOptions = queryOptions({
  queryKey: [...trpc.salons.list.queryKey(), "all"],
  queryFn: ({ signal }) => allPages((page) => trpcClient.salons.list.query({ page, pageSize: 100 }, { signal })),
})

export function busyTimes(draft: Draft, visits: Visit[]) {
  return new Set(
    visits
      .filter((v) => v.id !== draft.original?.id && v.date === draft.date && v.master.id === draft.master?.id)
      .map((v) => v.time),
  )
}

export async function saveBooking(draft: Draft, visits: Visit[]) {
  const { original, master, client, salon, date, time } = draft
  const name = draft.name.trim()
  if (!master || !client || !salon || !name)
    throw new Error("Choose a client, stylist and salon and enter an appointment name.")
  const start = dayjs(date + "T" + time)
  if (!start.isValid() || start.format("YYYY-MM-DD HH:mm") !== date + " " + time)
    throw new Error("Choose a valid local time.")
  const startsAt = start.toISOString()
  const moved = !original || original.time !== time || original.date !== date
  const reassigned = original?.master.id !== master.id
  if (original) {
    const current = visits.find((visit) => visit.id === original.id)
    if (
      !current ||
      current.name !== original.name ||
      current.master.id !== original.master.id ||
      current.date !== original.date ||
      current.time !== original.time
    ) {
      throw new Error("This appointment changed. Reopen it to review the latest details.")
    }
  }
  if ((moved || reassigned) && busyTimes(draft, visits).has(time))
    throw new Error("This stylist already has a booking at that time.")
  if (original) {
    return trpcClient.appointments.update.mutate({
      id: original.id,
      name,
      ...(moved ? { startsAt } : {}),
      ...(reassigned ? { masterId: master.id } : {}),
    })
  }
  return trpcClient.appointments.create.mutate({
    name,
    startsAt,
    clientId: client.id,
    masterId: master.id,
    salonId: salon.id,
  })
}
