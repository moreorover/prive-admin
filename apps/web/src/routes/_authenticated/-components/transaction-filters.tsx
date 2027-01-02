import type { ReactNode } from "react"

import { IconCalendar, IconSearch, IconChevronDown, IconCheck } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Collapsible, CollapsibleTrigger, CollapsiblePanel } from "@ui-sdk/react/collapsible"
import { Input } from "@ui-sdk/react/input"
import { SegmentedControl, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectInput,
  SelectList,
  SelectItem,
  SelectItemIndicator,
  SelectEmpty,
} from "@ui-sdk/react/select"
import dayjs from "dayjs"

import { formatBankAccountLabel } from "@/lib/bank-account-display"
import { dateRangeError } from "@/lib/date-range-error"
import { FormField } from "@/routes/-components/form-field"

import type {
  BankTransactionsOptions,
  BankTransactionsFilters,
  BankTransactionsSearch,
} from "../-data/bank-transactions-data"

import { Choice } from "../../-components/desk-choice"

const kinds = [
  { id: "all", name: "All types" },
  { id: "internal", name: "Internal only" },
  { id: "external", name: "External only" },
]
export function TransactionFilters({
  children,
  options,
  values,
  onChange,
}: {
  children?: ReactNode
  options: BankTransactionsOptions
  values: BankTransactionsSearch
  onChange: (filters: BankTransactionsFilters) => void
}) {
  const filtered = !!(
    values.bankAccountIds?.length ||
    values.bankAccountId ||
    values.entityId ||
    values.internal ||
    values.from ||
    values.to ||
    values.q
  )

  return (
    <Collapsible className="ledgerTools">
      <div className="ledgerControls">
        <div className="ledgerSearch">
          <IconSearch size={16} />
          <Input
            type="search"
            aria-label="Search transactions"
            placeholder="Search…"
            title="Search counterparty, purpose, reference, account or bank"
            maxLength={120}
            name="q"
            value={values.q ?? ""}
            onValueChange={(q) => onChange({ q: q || undefined })}
          />
        </div>
        <AccountFilter options={options} values={values} onChange={onChange} />
        <CollapsibleTrigger className="ledgerDates">
          <IconCalendar size={15} />
          <span>{dateLabel(values)}</span>
          <IconChevronDown size={14} />
        </CollapsibleTrigger>
        <Choice
          label="Transaction type"
          placeholder="All types"
          options={kinds}
          value={kinds.find((k) => k.id === values.internal)}
          change={({ id }) => onChange({ internal: id === "internal" || id === "external" ? id : undefined })}
        />
      </div>
      <CollapsiblePanel keepMounted>
        <div className="ledgerRange">
          {(["from", "to"] as const).map((key) => (
            <FormField
              key={key}
              label={key === "from" ? "From" : "To"}
              error={key === "to" ? dateRangeError(values.from, values.to) : undefined}
            >
              <Input
                type="date"
                name={key}
                value={values[key] ?? ""}
                min={key === "to" ? values.from : undefined}
                max={key === "from" ? values.to : undefined}
                onValueChange={(value) => onChange({ [key]: value || undefined })}
              />
            </FormField>
          ))}

          <Button disabled={!values.from && !values.to} onClick={() => onChange({ from: undefined, to: undefined })}>
            Reset dates
          </Button>
        </div>
      </CollapsiblePanel>
      <div className="ledgerQueues">
        <SegmentedControl
          aria-label="Review queue"
          value={values.ignored ? "ignored" : "pending"}
          onValueChange={(v) => onChange({ ignored: v === "ignored" || undefined })}
        >
          <SegmentedControlItem value="pending">Pending</SegmentedControlItem>
          <SegmentedControlItem value="ignored">Ignored</SegmentedControlItem>
        </SegmentedControl>
        {filtered && (
          <Button
            className="ledgerClear"
            onClick={() =>
              onChange({
                q: undefined,
                entityId: undefined,
                bankAccountId: undefined,
                bankAccountIds: undefined,
                internal: undefined,
                from: undefined,
                to: undefined,
              })
            }
          >
            Clear filters
          </Button>
        )}
        {children}
      </div>
    </Collapsible>
  )
}

function dateLabel({ from, to }: BankTransactionsSearch) {
  const start = from && dayjs(from).format("D MMM YYYY")
  const end = to && dayjs(to).format("D MMM YYYY")
  if (from && to) {
    if (from === to) return start
    if (from.slice(0, 7) === to.slice(0, 7)) return dayjs(from).format("D") + "–" + end
    if (from.slice(0, 4) === to.slice(0, 4)) return dayjs(from).format("D MMM") + " – " + end
    return start + " – " + end
  }
  if (start) return "From " + start
  if (end) return "To " + end
  return "All dates"
}

function AccountFilter({ options, values, onChange }: Parameters<typeof TransactionFilters>[0]) {
  const entities = new Map(options.entities.map((e) => [e.id, e.name]))
  const ids = values.bankAccountIds ?? (values.bankAccountId ? [values.bankAccountId] : [])
  const account = ids.length === 1 ? options.accounts.find((a) => a.id === ids[0]) : undefined
  const label = account && formatBankAccountLabel(account)
  const nickname = account && label !== account.iban.trim() ? account.displayName.trim() : "Account"
  const fallback = entities.get(values.entityId ?? "") ?? (ids.length ? "Unknown account" : "All accounts")
  return (
    <Select<string, true>
      multiple
      value={ids}
      onValueChange={(next) =>
        onChange({
          entityId: undefined,
          bankAccountId: undefined,
          bankAccountIds: next.length ? next : undefined,
        })
      }
    >
      <SelectTrigger aria-label="Bank accounts" className="ledgerAccountFilter" title={label}>
        <span>{ids.length > 1 ? ids.length + " accounts" : account ? nickname : fallback}</span>
        {account && <small>···· {account.iban.replace(/\s/g, "").slice(-4)}</small>}
        <IconChevronDown size={15} />
      </SelectTrigger>
      <SelectContent sideOffset={4} className="bankAccounts">
        <SelectInput aria-label="Search accounts" placeholder="Search accounts…" />
        <SelectEmpty>No accounts found</SelectEmpty>
        <SelectList>
          {options.accounts.map((a) => {
            const entity = entities.get(a.legalEntityId) ?? "Unknown entity"
            const name = formatBankAccountLabel(a)
            return (
              <SelectItem key={a.id} value={a.id} label={entity + " " + name}>
                <div>
                  {entity}
                  <small>{name}</small>
                </div>
                <SelectItemIndicator>
                  <IconCheck size={16} />
                </SelectItemIndicator>
              </SelectItem>
            )
          })}
        </SelectList>
      </SelectContent>
    </Select>
  )
}
