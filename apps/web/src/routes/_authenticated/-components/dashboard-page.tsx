import { IconChevronLeft, IconChevronRight, IconEye } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { EmptyState } from "@/components/page-state"
import { selectableRow } from "@/lib/clickable-row"
import { formatMinor, type Currency } from "@/lib/currency"
import {
  calculateMonthlyMetric,
  monthKeyFromDate,
  parseMonthKey,
  previousMonth,
  selectedMonthData,
  type HairMonthlyBreakdown,
  type MonthlyMetric,
} from "@/lib/dashboard-monthly-stats"
import { Entry } from "@/routes/-components/console-fields"
import { HeadingBar, Panel } from "@/routes/-components/console-layout"

import "./reports.css"

type TransactionStatsByCurrency = {
  currency: string
  months: { month: number; total: number }[]
  total: number
}

type DashboardPageProps = {
  selectedMonthKey: string
  transactionData: TransactionStatsByCurrency[] | undefined
  previousTransactionData: TransactionStatsByCurrency[] | undefined
  appointmentsData: HairMonthlyBreakdown | undefined
  previousAppointmentsData: HairMonthlyBreakdown | undefined
  salesData: HairMonthlyBreakdown | undefined
  previousSalesData: HairMonthlyBreakdown | undefined
  onSearchChange: (month: string) => void
}

export function DashboardPage({
  selectedMonthKey,
  transactionData,
  previousTransactionData,
  appointmentsData,
  previousAppointmentsData,
  salesData,
  previousSalesData,
  onSearchChange,
}: DashboardPageProps) {
  const selected = parseMonthKey(selectedMonthKey)
  const changeMonth = (offset: number) => {
    onSearchChange(monthKeyFromDate(new Date(selected.year, selected.month - 1 + offset, 1)))
  }

  return (
    <div className="opScreen monthlyReport">
      <HeadingBar
        title="Dashboard"

        actions={
          <div className="opRow monthControls">
            <Button aria-label="Previous month" onClick={() => changeMonth(-1)}>
              <IconChevronLeft size={16} />
            </Button>
            <Entry
              label="Dashboard month"
              type="month"
              value={selectedMonthKey}
              onChange={(v) => {
                if (v) onSearchChange(v)
              }}
            />
            <Button aria-label="Next month" onClick={() => changeMonth(1)}>
              <IconChevronRight size={16} />
            </Button>
          </div>
        }
      />

      <div className="metricLabels">
        <span>Measure</span>
        <span>Current</span>
        <span>Previous</span>
        <span>Change</span>
        <span>Change %</span>
      </div>
      <div>
        <TransactionStatsSection
          currentYearData={transactionData}
          previousYearData={previousTransactionData}
          selected={selected}
        />
        <HairStatsSection
          title="Appointment hair sales"
          currentYearData={appointmentsData}
          previousYearData={previousAppointmentsData}
          selected={selected}
          source="appointment"
          selectedMonthKey={selectedMonthKey}
        />
        <HairStatsSection
          title="Individual hair sales"
          currentYearData={salesData}
          previousYearData={previousSalesData}
          selected={selected}
          source="individual"
          selectedMonthKey={selectedMonthKey}
        />
      </div>
    </div>
  )
}

function TransactionStatsSection({
  currentYearData,
  previousYearData,
  selected,
}: {
  currentYearData: TransactionStatsByCurrency[] | undefined
  previousYearData: TransactionStatsByCurrency[] | undefined
  selected: { year: number; month: number }
}) {
  const prior = previousMonth(selected)
  const previousSource = prior.year === selected.year ? currentYearData : previousYearData
  const currencies = Array.from(
    new Set([
      ...(currentYearData ?? []).map((item) => item.currency),
      ...(previousSource ?? []).map((item) => item.currency),
    ]),
  ).sort()

  return (
    <Panel title="Transactions">
      {currencies.length > 0 ? (
        <div className="metricRows">
          {currencies.map((currency) => {
            const current = currentYearData
              ?.find((item) => item.currency === currency)
              ?.months.find((m) => m.month === selected.month)
            const previous = previousSource
              ?.find((item) => item.currency === currency)
              ?.months.find((m) => m.month === prior.month)
            return (
              <MetricRow
                key={currency}
                label={`Transactions ${currency}`}
                metric={calculateMonthlyMetric(current?.total ?? 0, previous?.total ?? 0)}
                formatValue={(value) => formatMinor(value, currency as Currency)}
              />
            )
          })}
        </div>
      ) : (
        <EmptyState compact>No transaction data for this month.</EmptyState>
      )}
    </Panel>
  )
}

function HairStatsSection({
  title,
  currentYearData,
  previousYearData,
  selected,
  source,
  selectedMonthKey,
}: {
  title: string
  currentYearData: HairMonthlyBreakdown | undefined
  previousYearData: HairMonthlyBreakdown | undefined
  selected: { year: number; month: number }
  source: "appointment" | "individual"
  selectedMonthKey: string
}) {
  const sales = { source, month: selectedMonthKey }
  const { current, previous } = selectedMonthData(currentYearData, previousYearData, selected)

  return (
    <Panel
      title={title}
      actions={
        <Link data-return-row={source} to="/hair-sales" search={sales} className="opLink">
          {<IconEye size={14} />}
          View sales
        </Link>
      }
    >
      <div className="metricRows">
        <MetricRow
          sales={sales}
          label="Weight"
          metric={calculateMonthlyMetric(current.weight, previous.weight)}
          formatValue={(value) => `${value}g`}
        />
        <MetricRow
          sales={sales}
          label="Sold for"
          metric={calculateMonthlyMetric(current.soldFor, previous.soldFor)}
          formatValue={(value) => formatMinor(value, "EUR")}
        />
        <MetricRow
          sales={sales}
          label="Profit"
          metric={calculateMonthlyMetric(current.profit, previous.profit)}
          formatValue={(value) => formatMinor(value, "EUR")}
        />
        <MetricRow
          sales={sales}
          label="Avg price/gram"
          metric={calculateMonthlyMetric(current.pricePerGram, previous.pricePerGram)}
          formatValue={(value) => formatMinor(value, "EUR")}
        />
      </div>
    </Panel>
  )
}

function MetricRow({
  sales,
  label,
  metric,
  formatValue,
}: {
  sales?: { source: "appointment" | "individual"; month: string }
  label: string
  metric: MonthlyMetric
  formatValue: (value: number) => string
}) {
  const positive = metric.difference >= 0

  const content = (
    <>
      <span>{label}</span>
      <strong>{formatValue(metric.current)}</strong>
      <span className="opMuted">
        <span className="mobileMetric">Previous </span>
        {formatValue(metric.previous)}
      </span>
      <span>
        <span className="mobileMetric">Change </span>
        {positive ? "+" : ""}
        {formatValue(metric.difference)}
      </span>
      <span className="opBadge" data-decline={!positive} data-flat={metric.difference === 0}>
        {positive ? "+" : ""}
        {metric.percentage}%
      </span>
    </>
  )
  if (sales)
    return (
      <Link
        {...selectableRow}
        className="metricRow"
        data-return-row={sales.source + "-" + label}
        to="/hair-sales"
        search={sales}
      >
        {content}
      </Link>
    )
  return <div className="metricRow">{content}</div>
}
