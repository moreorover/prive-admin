// @vitest-environment happy-dom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router"
import { createAgent } from "@ui-sdk/react/agent"
import { useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { expect, it, vi } from "vite-plus/test"

import { getVisibleAppNavGroups } from "@/lib/app-navigation"
import { StartTimePicker } from "@/routes/-components/start-time-picker"

import type { Draft } from "../-data/desk"

import { NavigationContext } from "./navigation-context"
import { DeskNavigation } from "./preview-controls"
import { UiSdkPreviewPage } from "./ui-sdk-preview-page"

function navigationRouter() {
  const root = createRootRoute()
  return createRouter({
    history: createMemoryHistory({ initialEntries: ["/appointments/123"] }),
    routeTree: root.addChildren([createRoute({ getParentRoute: () => root, path: "/calendar" })]),
  })
}

it.each([true, false])("retains all permitted destinations when collapsed (admin %s)", (isAdmin) => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() =>
      root.render(
        <RouterContextProvider router={navigationRouter()}>
          <DeskNavigation isAdmin={isAdmin} />
        </RouterContextProvider>,
      ),
    )
    const expected = [
      ...getVisibleAppNavGroups(isAdmin).flatMap((group) => group.items.map((item) => item.to)),
      "/profile",
    ]
    const links = () => Array.from(host.querySelectorAll("a"), (a) => a.getAttribute("href"))
    expect(links()).toEqual(expected)
    flushSync(() => host.querySelector("button")!.click())
    expect(host.querySelector("aside")?.dataset.compact).toBe("true")
    expect(host.querySelector("aside")?.dataset.scrollRestorationId).toBe("desk-navigation")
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
        <RouterContextProvider router={navigationRouter()}>
          <NavigationContext.Provider value={{ path: "/appointments/123", unassigned: 3, onSignOut: () => {} }}>
            <DeskNavigation isAdmin={false} />
          </NavigationContext.Provider>
        </RouterContextProvider>,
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

it("navigates through the mobile drawer without reloading the document", async () => {
  const router = navigationRouter()
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  const match = window.matchMedia("(max-width: 900px)")
  const original = window.matchMedia.bind(window)
  const media = vi
    .spyOn(window, "matchMedia")
    .mockImplementation((query) => (query === match.media ? match : original(query)))

  try {
    Object.defineProperty(match, "matches", { value: true, configurable: true })
    flushSync(() =>
      root.render(
        <RouterContextProvider router={router}>
          <DeskNavigation isAdmin={false} />
        </RouterContextProvider>,
      ),
    )
    const trigger = host.querySelector<HTMLButtonElement>('[aria-label="Open navigation"]')!
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    flushSync(() => trigger.click())
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    await vi.waitFor(() => expect(document.querySelector('[href="/calendar"]')).toBeTruthy())
    flushSync(() => document.querySelector<HTMLAnchorElement>('[href="/calendar"]')!.click())
    await vi.waitFor(() => expect(router.history.location.pathname).toBe("/calendar"))
    await vi.waitFor(() => expect(document.querySelector('[href="/calendar"]')).toBeNull())
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    flushSync(() => trigger.click())
    await vi.waitFor(() => expect(document.querySelector('[aria-label="Close navigation"]')).toBeTruthy())
    flushSync(() => document.querySelector<HTMLButtonElement>('[aria-label="Close navigation"]')!.click())
    await vi.waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("false"))
    flushSync(() => trigger.click())
    await vi.waitFor(() => expect(document.querySelector('[aria-label="Close navigation"]')).toBeTruthy())
    for (const matches of [false, true]) {
      Object.defineProperty(match, "matches", { value: matches })
      flushSync(() => match.dispatchEvent(new Event("change")))
      expect(Boolean(host.querySelector("aside"))).toBe(!matches)
    }
    expect(host.querySelector('[aria-label="Open navigation"]')?.getAttribute("aria-expanded")).toBe("false")
  } finally {
    root.unmount()
    host.remove()
    media.mockRestore()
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
      ["12:", "12:", false],
      ["2460", "24:60", false],
    ] as const) {
      const result = await agent.act({ steps: [{ ref: "Start time", action: "setValue", args: [typed] }] })
      await expect.poll(() => input.value).toBe(expected)
      expect(input.checkValidity()).toBe(valid)

      expect(result.ok).toBe(true)
    }
    await expect.poll(() => input.getAttribute("aria-invalid")).toBe("true")
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("24-hour time")
  } finally {
    root.unmount()
    host.remove()
  }
})

it.each(["19:45", "20:00", "07:05", ""])("focuses the start for %s and blocks booked times", async (value) => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  let selected = ""
  try {
    flushSync(() =>
      root.render(
        <StartTimePicker
          value={value}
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
    await vi.waitFor(() => expect(document.activeElement).toBe(slot(value || "08:00")))
    slot("09:15")!.click()
    expect(selected).toBe("09:15")
  } finally {
    root.unmount()
    host.remove()
  }
})

function TestSchedule() {
  const [draft, setDraft] = useState<Draft>()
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
        draft,
        change: setDraft,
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
    flushSync(() =>
      root.render(
        <RouterContextProvider router={navigationRouter()}>
          <TestSchedule />
        </RouterContextProvider>,
      ),
    )
    const labels = agent
      .snapshot()
      .filter((c) => !c.offPage && c.component !== "closed" && c.component !== "more")
      .map((c) => c.label)

    const selected = host.querySelector('.week button[aria-pressed="true"]')
    expect(host.querySelectorAll(".week button")).toHaveLength(7)
    expect(host.querySelector(".bookingDate")?.textContent).toContain("Wed, 23 Dec 2026")
    expect(selected?.querySelector("rect")?.getAttribute("width")).toBe("100")
    expect(selected?.textContent).toContain("Wed 23")
    expect(selected?.getAttribute("aria-description")).toContain("2 appointments")
    expect(labels.every(Boolean)).toBe(true)
    expect(labels).toEqual(
      expect.arrayContaining(["Search appointments", "Filter by stylist", "Filter by salon", "New appointment"]),
    )
    const result = await agent.act({ steps: [{ ref: "Search appointments", action: "setValue", args: ["Adele"] }] })
    expect(result.ok).toBe(true)
    await expect.poll(() => host.querySelectorAll(".visit").length).toBe(1)
    expect(selected?.querySelector("small")?.textContent).toBe("1")
    expect(host.textContent).toContain("Adele")
    expect(host.querySelector(".bookingRow a")?.getAttribute("href")).toBe("/appointments/Adele")
    expect(host.querySelectorAll(".bookingRow a")).toHaveLength(1)
  } finally {
    root.unmount()
    host.remove()
  }
})

it("opens the new and edit forms on demand with their own time and client", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  try {
    flushSync(() =>
      root.render(
        <RouterContextProvider router={navigationRouter()}>
          <TestSchedule />
        </RouterContextProvider>,
      ),
    )
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    for (const [selector, time] of [
      ['[aria-label="New appointment"]', ""],
      [".visit", "10:00"],
    ] as const) {
      const trigger = host.querySelector<HTMLButtonElement>(selector)!
      trigger.focus()
      flushSync(() => trigger.click())
      await vi.waitFor(() =>
        expect(document.querySelector<HTMLInputElement>('[role="dialog"] input[name="start"]')?.value).toBe(time),
      )
      const dialog = document.querySelector('[role="dialog"]')!
      expect(dialog.textContent).toContain(time ? "Adele" : "Choose client")
      expect(dialog.textContent).toContain("Pick time")
      const close = Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent === "Cancel")!
      flushSync(() => close.click())
      await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull())
    }
  } finally {
    root.unmount()
    host.remove()
  }
})
