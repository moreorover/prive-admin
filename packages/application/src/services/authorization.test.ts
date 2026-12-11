import { describe, expect, it } from "vite-plus/test"

import { hasPermission, permissionsForRole } from "./authorization"

describe("application authorization", () => {
  it("gives receptionists operational access without finance access", () => {
    expect(hasPermission("receptionist", "appointments.create")).toBe(true)
    expect(hasPermission("receptionist", "customers.create")).toBe(true)
    expect(hasPermission("receptionist", "notes.create")).toBe(true)
    expect(hasPermission("receptionist", "finance.read")).toBe(false)
    expect(hasPermission("receptionist", "banking.read")).toBe(false)
  })

  it("supports comma-separated Better Auth roles", () => {
    expect(hasPermission("user,admin", "users.manage")).toBe(true)
    expect(permissionsForRole("user,admin")).toContain("finance.create")
  })

  it("denies unknown or missing roles", () => {
    expect(hasPermission("superadmin", "finance.read")).toBe(false)
    expect(hasPermission(undefined, "appointments.read")).toBe(false)
  })
})
