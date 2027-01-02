import { expect, it } from "vite-plus/test"

import { inlineEntry } from "./inline-entry"

const html =
  '<script type="module" crossorigin src="/assets/index.js"></script><link rel="modulepreload" href="/assets/app.js">'
const entry = {
  code: 'import"./app.js";init()',
  fileName: "assets/index.js",
  imports: ["assets/app.js"],
  dynamicImports: [],
}

it("keeps the preload and resolves the inline import from nested page URLs", () => {
  expect(inlineEntry(html, entry)).toBe(
    '<script type="module">import"/assets/app.js";init()</script><link rel="modulepreload" href="/assets/app.js">',
  )
})

it("keeps the original external entry when its contents cannot safely move into HTML", () => {
  for (const change of [
    { code: entry.code + '"</SCRIPT>"' },
    { imports: ["assets/other.js"] },
    { dynamicImports: ["more.js"] },
    { code: entry.code.repeat(200) },
    { code: entry.code + ";import.meta.url" },
  ]) {
    expect(inlineEntry(html, { ...entry, ...change })).toBe(html)
  }
})
