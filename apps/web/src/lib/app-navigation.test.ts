import { describe, expect, it } from "vite-plus/test"

import { appNavGroups, flatAppNavItems, getActiveAppNavItem, getVisibleAppNavGroups } from "./app-navigation"

describe("app navigation", () => {
  it("exposes bank transactions under Workspace and matches its active route", () => {
    expect(appNavGroups.find((group) => group.label === "Workspace")?.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ to: "/bank-transactions", label: "Bank transactions" })]),
    )
    expect(getActiveAppNavItem("/bank-transactions")?.to).toBe("/bank-transactions")
    expect(getActiveAppNavItem("/bank-transactions-other")).toBeUndefined()
  })

  it("keeps settings as a visible account navigation item", () => {
    expect(appNavGroups.find((group) => group.label === "Account")?.items.map((item) => item.to)).toContain("/settings")
  })

  it("marks nested routes by their parent navigation item", () => {
    expect(getActiveAppNavItem("/customers/123")?.to).toBe("/customers")
    expect(getActiveAppNavItem("/legal-entities/entity-1/documents")?.to).toBe("/legal-entities")
    expect(getActiveAppNavItem("/hair-orders/order-1")?.to).toBe("/hair-orders")
  })

  it("includes top-level documents navigation with the unassigned badge", () => {
    expect(flatAppNavItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          to: "/documents",
          label: "Documents",
          badgeKey: "unassigned",
        }),
      ]),
    )
    expect(flatAppNavItems.find((item) => item.to === "/legal-entities")?.badgeKey).toBeUndefined()
  })

  it("only exposes user administration to admins", () => {
    expect(
      getVisibleAppNavGroups(false)
        .flatMap((group) => group.items)
        .some((item) => item.to === "/admin/users"),
    ).toBe(false)
    expect(
      getVisibleAppNavGroups(true)
        .flatMap((group) => group.items)
        .some((item) => item.to === "/admin/users"),
    ).toBe(true)
  })

  it("hides sensitive operational sections from receptionist-level users", () => {
    const visible = getVisibleAppNavGroups("receptionist")
      .flatMap((group) => group.items)
      .map((item) => item.to)

    expect(visible).not.toEqual(
      expect.arrayContaining(["/hair-orders", "/hair-sales", "/documents", "/legal-entities"]),
    )
  })

  it("keeps default role navigation aligned with the permission matrix", () => {
    const visible = (role: string) =>
      getVisibleAppNavGroups(role)
        .flatMap((group) => group.items)
        .map((item) => item.to)

    expect(visible("user")).toEqual(expect.arrayContaining(["/customers", "/calendar", "/settings"]))
    expect(visible("user")).not.toEqual(
      expect.arrayContaining(["/dashboard", "/cash", "/bank-transactions", "/legal-entities"]),
    )

    expect(visible("finance")).toEqual(expect.arrayContaining(["/dashboard", "/cash", "/bank-transactions"]))
    expect(visible("finance")).not.toEqual(
      expect.arrayContaining(["/documents", "/hair-orders", "/hair-sales", "/legal-entities"]),
    )

    expect(visible("manager")).toEqual(
      expect.arrayContaining(["/dashboard", "/documents", "/hair-orders", "/hair-sales", "/legal-entities"]),
    )
    expect(visible("admin")).toEqual(expect.arrayContaining(flatAppNavItems.map((item) => item.to)))
  })
})
