import { IconAdjustmentsHorizontal, IconSearch, IconChevronDown, IconCheck } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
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
import { useState } from "react"

import { formatBankAccountLabel } from "@/lib/bank-account-display"

import type {
  BankTransactionsOptions,
  BankTransactionsFilters,
  BankTransactionsSearch,
} from "../-data/bank-transactions-data"

import { Choice } from "../../-components/desk-choice"

const kinds = [
  { id: "all", name: "All transactions" },
  { id: "internal", name: "Internal only" },
  { id: "external", name: "External only" },
]
export function TransactionFilters({
  options,
  values,
  onChange,
}: {
  options: BankTransactionsOptions
  values: BankTransactionsSearch
  onChange: (filters: BankTransactionsFilters) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const entities = new Map(options.entities.map((e) => [e.id, e.name]))
  const ids = values.bankAccountIds ?? (values.bankAccountId ? [values.bankAccountId] : [])
  const selected = options.accounts.find((a) => a.id === ids[0])
  const count = [ids.length || values.entityId, values.internal, values.from, values.to].filter(Boolean).length
  const filtered = Boolean(count || values.q)
  return (
    <>
      <div className="customerTools">
        <SegmentedControl
          aria-label="Review queue"
          value={values.ignored ? "ignored" : "pending"}
          onValueChange={(v) => onChange({ ignored: v === "ignored" || undefined })}
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="pending">Pending</SegmentedControlItem>
          <SegmentedControlItem value="ignored">Ignored</SegmentedControlItem>
        </SegmentedControl>
        <Button
          className="bankToggle"
          aria-expanded={expanded}
          aria-controls="bankFilters"
          onClick={() => setExpanded(!expanded)}
        >
          <IconAdjustmentsHorizontal size={16} />
          Filters{count ? " (" + count + ")" : ""}
        </Button>
        <div className="customerSearch">
          <IconSearch size={16} />
          <Input
            type="search"
            aria-label="Search transactions"
            placeholder="Search transactions"
            title="Search counterparty, purpose, reference or bank"
            maxLength={120}
            name="q"
            value={values.q ?? ""}
            onValueChange={(q) => onChange({ q: q || undefined })}
          />
        </div>
      </div>
      <div className="bankFilters" id="bankFilters" data-expanded={expanded}>
        <div>
          <span>Bank accounts</span>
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
            <SelectTrigger aria-label="Bank accounts">
              <span>
                {ids.length > 1
                  ? ids.length + " accounts"
                  : (selected?.iban ?? entities.get(values.entityId ?? "") ?? "All bank accounts")}
              </span>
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
        </div>
        <div>
          <span>Type</span>
          <Choice
            label="Transaction type"
            placeholder="All transactions"
            options={kinds}
            value={kinds.find((k) => k.id === values.internal)}
            change={({ id }) => onChange({ internal: id === "internal" || id === "external" ? id : undefined })}
          />
        </div>
        {(["from", "to"] as const).map((key) => (
          <Field key={key}>
            <FieldLabel>{key === "from" ? "From" : "To"}</FieldLabel>
            <Input
              type="date"
              name={key}
              value={values[key] ?? ""}
              min={key === "to" ? values.from : undefined}
              max={key === "from" ? values.to : undefined}
              onValueChange={(value) => onChange({ [key]: value || undefined })}
            />
          </Field>
        ))}
        <Button
          disabled={!filtered}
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
      </div>
    </>
  )
}
