import { Button } from "@ui-sdk/react/button"
import dayjs from "dayjs"
import { useState } from "react"

import { formatMinor, type Currency } from "@/lib/currency"
import { Entry } from "@/routes/-components/console-fields"
import { PageNumbers } from "@/routes/-components/console-tools"

import {
  financeRangeFromDatePickerValue,
  type FinanceSearch,
  type PersonnelFinance,
} from "../-data/appointment-finance-data"

type Props = {
  search: FinanceSearch
  personnel: PersonnelFinance
  onSearch: (changes: Partial<FinanceSearch>) => void
}

function roleLabel(type: string) {
  return type === "master" ? "Master" : "Assistant"
}

type DateRangeValue = [string | null, string | null]

function FinancePeriodPicker({
  from,
  to,
  onChange,
}: {
  from: string
  to: string
  onChange: (range: DateRangeValue) => void
}) {
  const [draftRange, setDraftRange] = useState<DateRangeValue>(() => [from, to])
  const presets = [
    {
      label: "Last week",
      value: [
        dayjs().subtract(1, "week").startOf("week").format("YYYY-MM-DD"),
        dayjs().subtract(1, "week").endOf("week").format("YYYY-MM-DD"),
      ],
    },
    {
      label: "Last two weeks",
      value: [
        dayjs().subtract(2, "week").startOf("week").format("YYYY-MM-DD"),
        dayjs().subtract(1, "week").endOf("week").format("YYYY-MM-DD"),
      ],
    },
    {
      label: "Last month",
      value: [
        dayjs().subtract(1, "month").startOf("month").format("YYYY-MM-DD"),
        dayjs().subtract(1, "month").endOf("month").format("YYYY-MM-DD"),
      ],
    },
  ]
  return (
    <form
      className="opPeriod"
      onSubmit={(event) => {
        event.preventDefault()
        onChange(draftRange)
      }}
    >
      <div className="opRow">
        {presets.map((p) => (
          <Button type="button" key={p.label} onClick={() => onChange([p.value[0]!, p.value[1]!])}>
            {p.label}
          </Button>
        ))}
      </div>
      <div className="opRow">
        <Entry
          label="From"
          type="date"
          required
          value={draftRange[0]}
          onChange={(v) => setDraftRange([v, draftRange[1]])}
        />
        <Entry
          label="To"
          type="date"
          required
          min={draftRange[0] ?? undefined}
          value={draftRange[1]}
          onChange={(v) => setDraftRange([draftRange[0], v])}
        />
        <Button type="submit" className="primary">
          Apply
        </Button>
      </div>
    </form>
  )
}

export function AppointmentFinancePage({ search, personnel, onSearch }: Props) {
  const changePeriod = (changes: Partial<FinanceSearch>) => onSearch({ ...changes, personnelPage: 1 })
  const periodLabel = `${search.from} – ${search.to}`
  const currencies = Array.from(new Set(personnel.items.map((row) => row.currency)))

  return (
    <div className="opScreen">
      <div className="opStack">
        <div>
          <span className="opMuted">Owner finance</span>
          <h1>Personnel payouts</h1>
          <span className="opMuted">What was paid to each master and assistant during a selected period.</span>
        </div>

        <div className="opCard">
          <div className="opRow">
            <FinancePeriodPicker
              key={`${search.from}:${search.to}`}
              from={search.from}
              to={search.to}
              onChange={(value) => {
                const nextPeriod = financeRangeFromDatePickerValue(value)
                if (nextPeriod) changePeriod(nextPeriod)
              }}
            />
            <span className="opMuted">{personnel.totalCount} personnel with transactions</span>
          </div>
        </div>

        {personnel.totalCount > 0 && (
          <div className="opGrid">
            {currencies.map((currency) => {
              const total = personnel.items.reduce(
                (result, row) =>
                  row.currency === currency
                    ? { paid: result.paid + row.paid, credits: result.credits + row.credits }
                    : result,
                { paid: 0, credits: 0 },
              )
              return (
                <div key={currency} className="opCard">
                  <span className="opMuted">
                    {periodLabel} · {currency}
                  </span>
                  <h3>{formatMinor(total.paid, currency as Currency)}</h3>
                  <span>Paid to personnel{personnel.totalCount > personnel.pageSize ? " on this page" : ""}</span>
                  {total.credits > 0 && (
                    <span className="opWarn">
                      +{formatMinor(total.credits, currency as Currency)} credits / adjustments
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div className="opCard">
          <div className="opStack opTight">
            <div className="opBetween">
              <div>
                <h3>{periodLabel} payouts</h3>
                <span className="opMuted">
                  Paid amounts are calculated from negative personnel transactions. Credits remain separate.
                </span>
              </div>
            </div>
            {personnel.items.length ? (
              <div className="opTable">
                <table>
                  <thead>
                    <tr>
                      <th>Personnel</th>
                      <th>Role</th>
                      <th>Appointments</th>
                      <th>Paid</th>
                      <th>Credits / adjustments</th>
                      <th>Currency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {personnel.items.map((row) => (
                      <tr key={JSON.stringify([row.personnelId, row.currency])}>
                        <td data-label="Personnel">{row.personnelName ?? "Unknown personnel"}</td>
                        <td data-label="Role">
                          <span className="opBadge">{roleLabel(row.personnelType)}</span>
                        </td>
                        <td data-label="Appointments">{row.appointmentCount}</td>
                        <td data-label="Paid">{formatMinor(row.paid, row.currency)}</td>
                        <td data-label="Credits / adjustments">
                          {row.credits ? "+" + formatMinor(row.credits, row.currency) : "—"}
                        </td>
                        <td data-label="Currency">{row.currency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <span className="opMuted">No personnel payouts or credits recorded for {periodLabel}.</span>
            )}
            {personnel.totalCount > personnel.pageSize && (
              <div className="opCenter">
                <PageNumbers
                  value={personnel.page}
                  total={Math.ceil(personnel.totalCount / personnel.pageSize)}
                  onChange={(personnelPage) => onSearch({ personnelPage })}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
