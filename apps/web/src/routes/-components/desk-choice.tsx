import type { ComponentProps } from "react"

import { IconChevronDown } from "@tabler/icons-react"
import { Select, SelectTrigger, SelectContent, SelectItem, SelectList, SelectInput } from "@ui-sdk/react/select"

import type { Person } from "../-data/desk"

import { FormField } from "./form-field"
export function Choice({
  label,
  value,
  options,
  change,
  remote,
  placeholder,
}: {
  label: string
  value?: Person
  options: Person[]
  change: (v: Person) => void
  remote?: { search: string; setSearch: (value: string) => void; searching: boolean; more: boolean; resource?: string }
  placeholder: string
}) {
  const choices = Array.from(new Map(options.map((o) => [o.id, o])).values())
  return (
    <Select<string>
      value={value?.id ?? null}
      onValueChange={(id) => {
        const option = choices.find((o) => o.id === id)
        if (option) change(option)
      }}
      {...(remote ? { filter: false as const, query: remote.search, onQueryChange: remote.setSearch } : {})}
    >
      <SelectTrigger aria-label={label}>
        <span>{value?.name ?? placeholder}</span>
        <IconChevronDown size={15} />
      </SelectTrigger>
      <SelectContent sideOffset={4}>
        {!remote && choices.length > 8 && <SelectInput aria-label={"Search " + label} placeholder="Search…" />}
        {remote && (
          <SelectInput
            placeholder={"Search " + (remote.resource ?? "client") + "s"}
            aria-label={"Find " + (remote.resource ?? "client")}
            maxLength={120}
          />
        )}
        <SelectList>
          {choices.map((o) => (
            <SelectItem key={o.id} value={o.id} label={o.name}>
              {o.name}
            </SelectItem>
          ))}
        </SelectList>
        {remote?.searching ? (
          <span role="status">Searching…</span>
        ) : !choices.length ? (
          "No options available"
        ) : remote?.more ? (
          "First 100 results. Refine your search."
        ) : null}
      </SelectContent>
    </Select>
  )
}

export function ChoiceField({ error, ...props }: ComponentProps<typeof Choice> & { error?: string }) {
  return (
    <FormField label={props.label} error={error}>
      <Choice {...props} />
    </FormField>
  )
}
