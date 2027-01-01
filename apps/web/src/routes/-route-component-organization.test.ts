import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vite-plus/test"

const routesDir = fileURLToPath(new URL("./", import.meta.url))

function publicRouteFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) {
      if (entry.startsWith("-")) return []
      return publicRouteFiles(path)
    }
    if (!path.endsWith(".tsx")) return []

    const basename = path.split("/").at(-1) ?? ""
    if (basename.startsWith("-")) return []
    return [path]
  })
}

describe("route component organization", () => {
  it.each(["ui-sdk-preview-page", "preview-controls", "booking-editor"])("keeps %s free of server state", (name) => {
    const source = readFileSync(join(routesDir, "-components", name + ".tsx"), "utf8")
    expect(source).not.toMatch(/\b(useSession|useQuery|useMutation|use\w+Actions|fetch)\s*\(|@\/utils\/trpc/)
  })
  it.each([
    "bank-transactions-page",
    "transaction-rows",
    "transaction-amount",
    "transaction-dialogs",
    "transaction-files",
    "transaction-filters",
  ])("keeps %s prop-driven", (name) => {
    const source = readFileSync(join(routesDir, "_authenticated/-components/" + name + ".tsx"), "utf8")
    expect(source).not.toMatch(
      /\b(useQuery|useSuspenseQuery|useQueries|useMutation|useNavigate|useSearch|useBankTransactionImport|use\w+Actions)\s*\(/,
    )
    expect(source).not.toMatch(/from ["'](@\/utils\/trpc|@tanstack\/react-query|@tanstack\/react-router)["']/)
    expect(source).not.toMatch(/\bRoute\.use/)
    expect(source).not.toMatch(/from ["'].*\/-actions\//)
  })

  it.each([
    "-components/index-page",
    "$legalEntityId/-components/route-page",
    "$legalEntityId/-components/overview-page",
    "$legalEntityId/-components/salons-page",
    "$legalEntityId/bank-accounts/-components/index-page",
    "$legalEntityId/bank-accounts/-components/bank-account-id-page",
    "$legalEntityId/bank-accounts/-components/bank-account-form-modals",
  ])("keeps legal entity view %s free of server state", (name) => {
    const source = readFileSync(join(routesDir, "_authenticated/legal-entities", name + ".tsx"), "utf8")
    expect(source).not.toMatch(
      /\b(useQuery|useSuspenseQuery|useMutation|useQueries|use\w+Actions?|fetch)\s*\(|@\/utils\/trpc|Route\.use/,
    )
  })
  it.each([
    "-components/login-page",
    "-components/two-factor-page",
    "-components/console-fields",
    "-components/select-field",
    "-components/console-layout",
    "-components/console-sheet",
    "-components/switcher",
    "-components/page-numbers",
    "-components/amount-entry",
    "-components/form-actions",
    "-components/start-time-picker",
    ...[
      "-components/dashboard-page",
      "-components/profile-page",
      "-components/profile-dialogs",
      "-components/settings-page",
      "-components/cash-page",
      "-components/calendar-page",
      "-components/calendar-jump",
      "-components/calendar-day",
      "-components/calendar-tools",
      "admin/-components/users-page",
      "admin/-components/user-dialogs",
      "admin/-components/sessions-dialog",
      "documents/-components/index-page",
      "documents/$documentId/-components/match-page",
      "salons/-components/salon-id-page",
    ].map((file) => "_authenticated/" + file),
  ])("keeps %s independent of server actions", (file) => {
    const source = readFileSync(join(routesDir, file + ".tsx"), "utf8")
    expect(source).not.toMatch(
      /\b(useQuery|useSuspenseQuery|useMutation|useQueries|use\w+Actions?|fetch)\s*\(|@\/utils\/trpc|authClient\.|Route\.use|\.mutate(?:Async)?\(/,
    )
  })
  it("keeps account-detail attachment downloads and notifications in the route owner", () => {
    const source = readFileSync(
      join(
        routesDir,
        "_authenticated/legal-entities/$legalEntityId/bank-accounts/-components/bank-account-id-page.tsx",
      ),
      "utf8",
    )
    expect(source).not.toMatch(/\b(useQuery|useMutation|useBankAttachmentExport)\s*\(/)
    expect(source).not.toMatch(/\bfetch\s*\(/)
    expect(source).not.toMatch(/window\.location|notifications\.show/)
    expect(source).not.toMatch(/from ["']@prive-admin-tanstack\/ui\/notifications["']/)
  })

  it.each(publicRouteFiles(routesDir))("keeps custom components outside route file %s", (path) => {
    const source = readFileSync(path, "utf8")
    expect(source).not.toMatch(/function\s+(?!Route\b|RouteComponent\b)[A-Z][A-Za-z0-9_]*/)
    expect(source).not.toMatch(/(?:const|let|var)\s+(?!Route\b|RouteComponent\b)[A-Z][A-Za-z0-9_]*\s*=/)
  })
})
