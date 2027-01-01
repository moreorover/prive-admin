import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod/mini"

import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { OverviewTab } from "./-components/overview-page"

const searchSchema = z.object({
  year: z.optional(z.int().check(z.gte(2000), z.lte(3000))),
})

export const Route = createFileRoute("/_authenticated/legal-entities/$legalEntityId/overview")({
  component: RouteComponent,
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ year: search.year ?? new Date().getFullYear() }),
  loader: async ({ context, deps, params }) => {
    await context.queryClient.ensureQueryData(
      trpc.reports.bankAccountMonthlyBreakdown.queryOptions({ year: deps.year, legalEntityId: params.legalEntityId }),
    )
  },
})

function RouteComponent() {
  const { legalEntityId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const currentYear = new Date().getFullYear()
  const year = search.year ?? currentYear
  const bankAccountsQuery = useQuery(trpc.reports.bankAccountMonthlyBreakdown.queryOptions({ year, legalEntityId }))
  const bankAccounts = bankAccountsQuery.data ?? []

  return (
    <PageData resource="bank accounts" queries={[bankAccountsQuery]}>
      <OverviewTab
        legalEntityId={legalEntityId}
        year={year}
        currentYear={currentYear}
        bankAccounts={bankAccounts}
        onYearChange={(next) => navigate({ search: { year: next } })}
      />
    </PageData>
  )
}
