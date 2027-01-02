import { expect, it } from "vite-plus/test"

import { optionalPage, boundedPage, optionalMonth } from "./search"

it("keeps optional and defaulted page searches distinct", () => {
  expect(optionalPage.parse(undefined)).toBeUndefined()
  expect(boundedPage.parse(undefined)).toBe(1)
  expect(boundedPage.parse("1000")).toBe(1000)
  expect(boundedPage.safeParse(1001).success).toBe(false)
  expect(optionalPage.parse("1001")).toBe(1001)
  for (const value of [0, -1, "1.2", "", null, "10x"]) {
    expect(optionalPage.safeParse(value).success).toBe(false)
    expect(boundedPage.safeParse(value).success).toBe(false)
  }
})
it("accepts only year-month filters with padded months", () => {
  expect(optionalMonth.parse(undefined)).toBeUndefined()
  expect(optionalMonth.parse("2026-12")).toBe("2026-12")
  for (const value of ["2026-00", "2026-13", "2026-7", "2026-01-02"])
    expect(optionalMonth.safeParse(value).success).toBe(false)
})
