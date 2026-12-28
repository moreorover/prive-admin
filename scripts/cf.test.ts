import { afterEach, expect, it, vi } from "vite-plus/test"

import { cfJson } from "./cf.ts"

const spawn = vi.hoisted(() => vi.fn())
vi.mock("node:child_process", () => ({ spawnSync: spawn }))
afterEach(() => vi.resetAllMocks())

it("ignores only a missing preview during deletion", () => {
  spawn.mockReturnValue({ status: 1, stderr: JSON.stringify({ error: { status: 404, errors: [{ code: 10025 }] } }) })
  expect(cfJson("previews", "delete", "pr-42")).toBeUndefined()
  expect(() => cfJson("d1", "delete", "unknown")).toThrow()
  spawn.mockReturnValue({ status: 1, stderr: JSON.stringify({ error: { status: 403 } }) })
  expect(() => cfJson("previews", "delete", "pr-42")).toThrow()
})
