import { expect, it, vi } from "vite-plus/test"

import { devOrigin, devWorker, preview } from "../apps/web/cloudflare.config.ts"
import databases from "../apps/web/d1.json" with { type: "json" }
import { migrations } from "./d1-client.ts"
import { previewResources } from "./preview-resources.ts"

const name = "prive-admin-preview-pr-42"
const uuid = "11111111-2222-4333-8444-555555555555"

it.each(["", "0", "01", "-1", "prod", "42/../dev", undefined])("rejects invalid PR %s", (number) => {
  expect(() => preview(number)).toThrow("positive PR")
})

it.each([databases.dev, databases.prod, "", undefined])(
  "refuses shared or missing IDs for migrations and deletion (%s)",
  async (id) => {
    const cf = vi.fn((command: string) => (command === "d1" ? [{ name, uuid: id }] : undefined))
    const resources = previewResources("42", cf)
    await expect(resources.prepare(vi.fn())).rejects.toThrow("dedicated")
    expect(resources.cleanup).toThrow("dedicated")
    expect(cf).not.toHaveBeenCalledWith("d1", "delete", id, "--force")
  },
)

it("provisions once, then migrates the same PR database on every push", async () => {
  let created = false
  let bucket = false
  const cf = vi.fn((...args: string[]) => {
    switch (args.slice(0, 2).join(" ")) {
      case "d1 list":
        return created ? [{ name, uuid }] : [{ name: name + "0", uuid: databases.dev }]
      case "d1 create":
        created = true
        return { name, uuid }
      case "r2 buckets":
        if (args[2] === "create") bucket = true
        return { buckets: bucket ? [{ name }] : [{ name: name + "0" }] }
    }
  })
  const { prepare, pr } = previewResources("42", cf)
  expect(pr.origin).toBe(`https://pr-42-${new URL(devOrigin).hostname}`)
  expect(await prepare(vi.fn())).toBe(uuid)
  expect(await prepare(vi.fn())).toBe(uuid)
  expect(cf.mock.calls.filter((call) => call[1] === "list")).toHaveLength(2)
  expect(cf.mock.calls.filter((call) => call.includes("create"))).toEqual([
    ["d1", "create", "--name", name],
    ["r2", "buckets", "create", "--name", name],
  ])
  expect(cf.mock.calls.filter((call) => call[1] === "migrations")).toEqual(
    Array(2).fill(["d1", "migrations", "apply", uuid, "--dir", migrations, "--table", "cf_migrations"]),
  )
})

it("removes the preview first, drains multiple R2 pages and ignores other PRs on retry", () => {
  const cf = vi
    .fn()
    .mockReturnValueOnce(undefined)
    .mockReturnValueOnce([{ name, uuid }])
    .mockReturnValueOnce(undefined)
    .mockReturnValueOnce({ buckets: [{ name }] })
    .mockReturnValueOnce([{ key: "a/b" }])
    .mockReturnValueOnce(undefined)
    .mockReturnValueOnce([{ key: "c" }])
    .mockReturnValueOnce(undefined)
    .mockReturnValueOnce([])
    .mockReturnValueOnce(undefined)
    .mockReturnValueOnce(undefined)
    .mockReturnValueOnce([{ name: name + "0", uuid }])
    .mockReturnValueOnce({ buckets: [{ name: name + "0" }] })
  const { cleanup } = previewResources("42", cf)
  cleanup()
  cleanup()
  expect(cf.mock.calls[0]).toEqual(["previews", "delete", "pr-42", "--worker", devWorker, "--force"])
  for (const key of ["a/b", "c"])
    expect(cf).toHaveBeenCalledWith(
      "r2",
      "objects",
      "bulk-delete",
      "--bucket-name",
      name,
      "--body",
      JSON.stringify([key]),
      "--force",
    )
  expect(cf.mock.calls.filter((call) => call[0] !== "previews" && call.includes("delete"))).toEqual([
    ["d1", "delete", uuid, "--force"],
    ["r2", "buckets", "delete", name, "--force"],
  ])
})

it("does not delete storage on preview API failures", () => {
  const cf = vi.fn(() => {
    throw Error("forbidden")
  })
  expect(previewResources("42", cf).cleanup).toThrow("forbidden")
  expect(cf).toHaveBeenCalledTimes(1)
})

it.each([
  undefined,
  { name: name + "0", uuid },
  { name },
  { name, uuid: databases.prod },
  { name, uuid: databases.dev },
])("rejects an unsafe D1 creation response before seeding (%j)", async (created) => {
  const cf = vi.fn().mockReturnValueOnce([]).mockReturnValueOnce(created)
  const seed = vi.fn()
  await expect(previewResources("42", cf).prepare(seed)).rejects.toThrow(/preview database/i)
  expect(seed).not.toHaveBeenCalled()
  expect(cf).toHaveBeenCalledTimes(2)
})
