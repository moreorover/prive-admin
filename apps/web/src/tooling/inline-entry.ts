type Entry = { code: string; fileName: string; imports: string[]; dynamicImports: string[] }

// Inline only Vite's small modulepreload shim and its single static import.
// Leave other entry shapes external so relative imports still resolve against the chunk.
export function inlineEntry(html: string, entry?: Entry) {
  if (!entry || entry.code.length > 2048 || entry.imports.length !== 1 || entry.dynamicImports.length) return html
  const {
    code,
    fileName,
    imports: [app],
  } = entry
  if (!/^assets\/[\w.-]+\.js$/.test(app) || /<\/script|import\.meta/i.test(code)) return html
  const relative = "./" + app.slice("assets/".length)
  if (!code.startsWith('import"' + relative + '";')) return html
  return html.replace(
    '<script type="module" crossorigin src="/' + fileName + '"></script>',
    () => '<script type="module">' + code.replace(relative, "/" + app) + "</script>",
  )
}
