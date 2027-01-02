import { QueryClient } from "@tanstack/react-query"
import { afterEach, expect, it, vi } from "vite-plus/test"

import { trpc } from "@/utils/trpc"

import { saveBooking, weekOptions, busyTimes } from "./desk"

type RequestStub = (url: string, options: { body: string }) => Promise<Response>
const visit = {
  id: "visit",
  date: "2026-12-23",
  time: "10:15",
  name: "Trim",
  client: { id: "client", name: "Client" },
  master: { id: "master", name: "Stylist" },
  salon: { id: "salon", name: "Salon" },
}
const startsAt = new Date(2026, 11, 23, 10, 15).toISOString()
const reply = (data: unknown) => Response.json([{ result: { data } }])
afterEach(() => vi.unstubAllGlobals())

it("loads every page in the local Monday to Sunday range and participates in list invalidation", async () => {
  const fetch = vi
    .fn<RequestStub>()
    .mockResolvedValueOnce(reply({ items: [{ ...visit, startsAt }], pageSize: 1, totalCount: 2 }))
    .mockResolvedValueOnce(reply({ items: [{ ...visit, id: "second", startsAt }], pageSize: 1, totalCount: 2 }))
  vi.stubGlobal("fetch", fetch)
  const cache = new QueryClient()
  const options = weekOptions(visit.date, "user")
  expect(await cache.fetchQuery(options)).toEqual([visit, { ...visit, id: "second" }])
  const url = new URL(fetch.mock.calls[1]![0], "http://localhost")
  expect(JSON.parse(url.searchParams.get("input")!)["0"]).toEqual({
    startDate: new Date(2026, 11, 21).toISOString(),
    endDate: new Date(2026, 11, 27, 23, 59, 59, 999).toISOString(),
    page: 2,
    pageSize: 100,
  })
  expect(weekOptions("2026-12-27", "user").queryKey).toEqual(options.queryKey)
  expect(weekOptions("2026-12-28", "user").queryKey).not.toEqual(options.queryKey)
  await cache.invalidateQueries({ queryKey: trpc.appointments.list.queryKey() })
  expect(cache.getQueryState(options.queryKey)?.isInvalidated).toBe(true)
  cache.clear()
})

it("sends real resource IDs and converts local time on creation", async () => {
  const fetch = vi.fn<RequestStub>().mockResolvedValueOnce(reply({ id: "created" }))
  vi.stubGlobal("fetch", fetch)
  await expect(saveBooking(visit, [])).resolves.toEqual({ id: "created" })
  expect(fetch.mock.calls[0]![0]).toContain("appointments.create")
  expect(JSON.parse(fetch.mock.calls[0]![1].body)["0"]).toEqual({
    name: "Trim",
    startsAt,
    clientId: "client",
    masterId: "master",
    salonId: "salon",
  })
})
it("allows the original start and omits unchanged master and timestamp on edit", async () => {
  const fetch = vi.fn<RequestStub>().mockResolvedValueOnce(reply({ id: "visit" }))
  vi.stubGlobal("fetch", fetch)
  const draft = { ...visit, original: visit, name: "  Updated  " }
  expect(busyTimes(draft, [visit]).size).toBe(0)
  await saveBooking(draft, [visit])
  expect(fetch.mock.calls[0]![0]).toContain("appointments.update")
  expect(JSON.parse(fetch.mock.calls[0]![1].body)["0"]).toEqual({ id: "visit", name: "Updated" })
})
it("rejects invalid or busy times before writing and passes through errors", async () => {
  const fetch = vi.fn<RequestStub>().mockRejectedValue(new Error("Disconnected"))
  vi.stubGlobal("fetch", fetch)
  await expect(saveBooking(visit, [visit])).rejects.toThrow("already has")
  await expect(saveBooking({ ...visit, time: "25:30" }, [])).rejects.toThrow("valid local time")
  expect(fetch).not.toHaveBeenCalled()
  await expect(saveBooking({ ...visit, original: visit }, [{ ...visit, time: "10:30" }])).rejects.toThrow(
    "appointment changed",
  )
  expect(fetch).not.toHaveBeenCalled()
  await expect(
    saveBooking({ ...visit, original: visit, time: "11:30", master: { id: "other", name: "Other" } }, [visit]),
  ).rejects.toThrow("Disconnected")
  expect(JSON.parse(fetch.mock.calls[0]![1].body)["0"]).toEqual({
    id: "visit",
    name: "Trim",
    masterId: "other",
    startsAt: new Date(2026, 11, 23, 11, 30).toISOString(),
  })
})
