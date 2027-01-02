import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

const invalidateQueries = vi.fn<(input: { queryKey: unknown[] }) => void>()
const mutationOptions: unknown[] = []

vi.mock("@tanstack/react-query", () => ({
  queryOptions: (options: unknown) => options,
  useMutation: vi.fn<(options: unknown) => { isPending: boolean; mutate: () => void }>((options) => {
    mutationOptions.push(options)
    return { isPending: false, mutate: vi.fn<() => void>() }
  }),
  useQueryClient: vi.fn<() => { invalidateQueries: typeof invalidateQueries }>(() => ({ invalidateQueries })),
}))

vi.mock("@prive-admin-tanstack/ui/notifications", () => ({
  notifications: { show: vi.fn<() => void>() },
}))

vi.mock("@/utils/trpc", () => ({
  trpc: {
    hairAssigned: { get: { queryKey: () => ["hairAssigned", "get"] } },
    salons: { list: { queryKey: () => ["salons", "list"] } },
    personnel: { list: { queryKey: () => ["personnel", "list"] } },
    customers: {
      appointments: { list: { queryKey: () => ["customers", "appointments", "list"] } },
      summary: { queryKey: () => ["customers", "summary"] },
    },
    appointments: {
      create: { mutationOptions: () => ({ mutationKey: ["appointments", "create"] }) },
      get: {
        queryKey: () => ["appointments", "get"],
        queryOptions: ({ id }: { id: string }) => ({ queryKey: ["appointments", "get", id] }),
      },
      unlinkPersonnel: { mutationOptions: () => ({ mutationKey: ["appointments", "unlinkPersonnel"] }) },
      linkPersonnel: { mutationOptions: () => ({ mutationKey: ["appointments", "linkPersonnel"] }) },
      list: {
        queryKey: () => ["appointments", "list"],
        queryOptions: (input: unknown) => ({ queryKey: ["appointments", "list", input] }),
      },
      update: { mutationOptions: () => ({ mutationKey: ["appointments", "update"] }) },
    },
  },
}))

describe("appointment actions", () => {
  beforeEach(() => {
    invalidateQueries.mockClear()
    mutationOptions.length = 0
  })

  it("invalidates appointment detail and list queries after an appointment update", async () => {
    const { useAppointmentPersonnelActions } = await import("./appointment-actions")

    useAppointmentPersonnelActions({ appointmentId: "appointment-1" })
    const updateOptions = mutationOptions.find(
      (options) => (options as { mutationKey?: string[] }).mutationKey?.at(-1) === "update",
    ) as { onSuccess: () => void }

    updateOptions.onSuccess()
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["hairAssigned", "get"] })

    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["appointments", "get", "appointment-1"] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["appointments", "list"] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["customers", "appointments", "list"] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["customers", "summary"] })
  })

  it("refreshes the calendar, appointment and customer records after a daily booking", async () => {
    const { useSaveBookingAction } = await import("./appointment-actions")
    const { weekOptions } = await import("../../-data/desk")
    const saved = vi.fn<() => void>()
    useSaveBookingAction(weekOptions("2026-11-24", "user"), saved)
    const update = mutationOptions[0] as { onSuccess: () => Promise<void> }
    await update.onSuccess()
    expect(saved).toHaveBeenCalledOnce()
    for (const queryKey of [
      ["appointments", "list"],
      ["appointments", "get"],
      ["hairAssigned", "get"],
      ["customers", "appointments", "list"],
      ["customers", "summary"],
    ]) {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey })
    }
  })

  it("refreshes membership and customer histories after removal", async () => {
    const { useAppointmentPersonnelActions } = await import("./appointment-actions")
    useAppointmentPersonnelActions({ appointmentId: "appointment-1" })
    const remove = mutationOptions.find(
      (options) => (options as { mutationKey?: string[] }).mutationKey?.at(-1) === "unlinkPersonnel",
    ) as { onSuccess: () => Promise<void> }
    await remove.onSuccess()
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["appointments", "get", "appointment-1"] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["customers", "appointments", "list"] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["customers", "summary"] })
  })

  it("keeps the existing master update action available", async () => {
    const { useAppointmentPersonnelActions } = await import("./appointment-actions")

    const actions = useAppointmentPersonnelActions({ appointmentId: "appointment-1" })

    expect(actions.updateMaster).toBe(actions.updateAppointment)
  })
})
