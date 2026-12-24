// @vitest-environment happy-dom
import { createAgent } from "@ui-sdk/react/agent"
import { useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { expect, it } from "vite-plus/test"

import { getVisibleAppNavGroups } from "@/lib/app-navigation"
import { StartTimePicker } from "@/routes/-components/start-time-picker"

import { NavigationContext } from "./navigation-context"
import { DeskNavigation } from "./preview-controls"
import { UiSdkPreviewPage } from "./ui-sdk-preview-page"

it.each([true, false])("retains all permitted destinations when collapsed (admin %s)", (isAdmin) => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() => root.render(<DeskNavigation isAdmin={isAdmin} />))
    const expected = [
      ...getVisibleAppNavGroups(isAdmin).flatMap((group) => group.items.map((item) => item.to)),
      "/profile",
    ]
    const links = () => Array.from(host.querySelectorAll("a"), (a) => a.getAttribute("href"))
    expect(links()).toEqual(expected)
    flushSync(() => host.querySelector("button")!.click())
    expect(host.querySelector("aside")?.dataset.compact).toBe("true")
    expect(links()).toEqual(expected)
  } finally {
    sessionStorage.removeItem("desk-compact")
    root.unmount()
    host.remove()
  }
})

it("keeps appointment navigation and account actions available on detail pages", () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  const agent = createAgent()
  try {
    flushSync(() =>
      root.render(
        <NavigationContext.Provider value={{ path: "/appointments/123", unassigned: 3, onSignOut: () => {} }}>
          <DeskNavigation isAdmin={false} />
        </NavigationContext.Provider>,
      ),
    )
    expect(host.querySelector('a[aria-current="page"]')?.getAttribute("href")).toBe("/appointments")
    expect(host.querySelector('a[href="/documents"]')?.textContent).toContain("(3)")
    expect(agent.snapshot().map((item) => item.label)).toEqual(
      expect.arrayContaining(["Sign out", "Documents (3)", expect.stringMatching(/^Theme · /)]),
    )
  } finally {
    root.unmount()
    host.remove()
  }
})

it("formats compact times in one required field and rejects invalid starts", async () => {
  const agent = createAgent()
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  function render(value: string) {
    root.render(<StartTimePicker value={value} busy={new Set()} onChange={render} />)
  }
  try {
    flushSync(() => render(""))
    expect(host.querySelectorAll("input")).toHaveLength(1)
    const input = host.querySelector("input")!
    expect(input.checkValidity()).toBe(false)
    for (const [typed, expected, valid] of [
      ["1015", "10:15", true],
      ["23:59", "23:59", true],
      ["2460", "24:60", false],
      ["12:", "12:", false],
    ] as const) {
      const result = await agent.act({ steps: [{ ref: "Start time", action: "setValue", args: [typed] }] })
      await expect.poll(() => input.value).toBe(expected)
      expect(input.checkValidity()).toBe(valid)
      expect(result.ok).toBe(true)
    }
  } finally {
    root.unmount()
    host.remove()
  }
})

it("offers available starts and blocks booked times", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  let selected = ""
  try {
    flushSync(() =>
      root.render(
        <StartTimePicker
          value=""
          busy={new Set(["09:00"])}
          onChange={(v) => {
            selected = v
          }}
        />,
      ),
    )
    const agent = createAgent()
    const result = await agent.act({ steps: [{ ref: "Pick time", action: "setOpen", args: [true] }] })
    expect(result.ok).toBe(true)
    const slot = (time: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent === time)
    await expect.poll(() => slot("09:00")?.disabled).toBe(true)
    slot("09:15")!.click()
    expect(selected).toBe("09:15")
  } finally {
    root.unmount()
    host.remove()
  }
})

function TestSchedule() {
  const [filters, setFilters] = useState({ text: "", staff: "", salon: "" })
  const date = "2026-12-23"
  const visits = ["Adele", "Marta"].map((name, i) => ({
    id: name,
    name: "Cut",
    date,
    time: i ? "11:15" : "10:00",
    client: { id: name, name },
    master: { id: "master", name: "Laura" },
    salon: { id: "salon", name: "City" },
  }))
  return (
    <UiSdkPreviewPage
      loading={false}
      failed={false}
      retry={() => {}}
      date={date}
      visits={visits}
      filters={filters}
      setFilters={setFilters}
      setDate={() => {}}
      editor={{
        change: () => {},
        customers: [],
        masters: [],
        salons: [],
        search: "",
        setSearch: () => {},
        searching: false,
        more: false,
        pending: false,
        submit: () => {},
      }}
    />
  )
}

it("exposes named schedule controls and filters bookings through UI SDK", async () => {
  const agent = createAgent()
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() => root.render(<TestSchedule />))
    const labels = agent
      .snapshot()
      .filter((c) => !c.offPage && c.component !== "closed" && c.component !== "more")
      .map((c) => c.label)

    const selected = host.querySelector('.week button[aria-pressed="true"]')
    expect(selected?.textContent).toContain("Wed 23")
    expect(selected?.getAttribute("aria-description")).toContain("2 appointments")
    expect(labels.every(Boolean)).toBe(true)
    expect(labels).toEqual(
      expect.arrayContaining(["Search appointments", "Filter by stylist", "Filter by salon", "New appointment"]),
    )
    const result = await agent.act({ steps: [{ ref: "Search appointments", action: "setValue", args: ["Adele"] }] })
    expect(result.ok).toBe(true)
    await expect.poll(() => host.querySelectorAll(".visit").length).toBe(1)
    expect(host.textContent).toContain("Adele")
  } finally {
    root.unmount()
    host.remove()
  }
})
