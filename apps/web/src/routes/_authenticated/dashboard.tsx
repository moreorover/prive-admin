import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod/mini"

import { monthKeyFromDate, parseMonthKey, selectedYearInputs } from "@/lib/dashboard-monthly-stats"
import { PageData } from "@/routes/-data/page-data"
import { optionalMonth } from "@/routes/-data/search"
import { trpc } from "@/utils/trpc"

import { DashboardPage } from "./-components/dashboard-page"

const searchSchema = z.object({
  month: optionalMonth,
})

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: RouteComponent,
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => {
    const selected = parseMonthKey(search.month ?? monthKeyFromDate(new Date()))
    return selectedYearInputs(selected)
  },
  loader: async ({ context, deps }) => {
    const queries = [
      context.queryClient.ensureQueryData(trpc.dashboard.transactionStats.queryOptions({ year: deps.currentYear })),
      context.queryClient.ensureQueryData(trpc.dashboard.hairAssignedStats.queryOptions({ year: deps.currentYear })),
      context.queryClient.ensureQueryData(
        trpc.dashboard.hairAssignedThroughSaleStats.queryOptions({ year: deps.currentYear }),
      ),
    ]

    if (deps.previousYear) {
      queries.push(
        context.queryClient.ensureQueryData(trpc.dashboard.transactionStats.queryOptions({ year: deps.previousYear })),
        context.queryClient.ensureQueryData(trpc.dashboard.hairAssignedStats.queryOptions({ year: deps.previousYear })),
        context.queryClient.ensureQueryData(
          trpc.dashboard.hairAssignedThroughSaleStats.queryOptions({ year: deps.previousYear }),
        ),
      )
    }

    await Promise.all(queries)
  },
})

function RouteComponent() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const selectedMonthKey = search.month ?? monthKeyFromDate(new Date())
  const selected = parseMonthKey(selectedMonthKey)
  const { currentYear, previousYear } = selectedYearInputs(selected)
  const transactionDataQuery = useQuery(trpc.dashboard.transactionStats.queryOptions({ year: currentYear }))
  const transactionData = transactionDataQuery.data
  const previousTransactionDataQuery = useQuery({
    ...trpc.dashboard.transactionStats.queryOptions({ year: previousYear ?? currentYear }),
    enabled: !!previousYear,
  })
  const previousTransactionData = previousTransactionDataQuery.data
  const appointmentsDataQuery = useQuery(trpc.dashboard.hairAssignedStats.queryOptions({ year: currentYear }))
  const appointmentsData = appointmentsDataQuery.data
  const previousAppointmentsDataQuery = useQuery({
    ...trpc.dashboard.hairAssignedStats.queryOptions({ year: previousYear ?? currentYear }),
    enabled: !!previousYear,
  })
  const previousAppointmentsData = previousAppointmentsDataQuery.data
  const salesDataQuery = useQuery(trpc.dashboard.hairAssignedThroughSaleStats.queryOptions({ year: currentYear }))
  const salesData = salesDataQuery.data
  const previousSalesDataQuery = useQuery({
    ...trpc.dashboard.hairAssignedThroughSaleStats.queryOptions({ year: previousYear ?? currentYear }),
    enabled: !!previousYear,
  })
  const previousSalesData = previousSalesDataQuery.data

  return (
    <PageData
      resource="dashboard"
      queries={[
        transactionDataQuery,
        appointmentsDataQuery,
        salesDataQuery,
        ...(previousYear ? [previousTransactionDataQuery, previousAppointmentsDataQuery, previousSalesDataQuery] : []),
      ]}
    >
      <DashboardPage
        selectedMonthKey={selectedMonthKey}
        transactionData={transactionData}
        previousTransactionData={previousTransactionData}
        appointmentsData={appointmentsData}
        previousAppointmentsData={previousAppointmentsData}
        salesData={salesData}
        previousSalesData={previousSalesData}
        onSearchChange={(month) => navigate({ search: { month } })}
      />
    </PageData>
  )
}
