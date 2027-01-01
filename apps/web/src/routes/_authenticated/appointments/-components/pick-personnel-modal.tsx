import { Button } from "@ui-sdk/react/button"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { useState } from "react"

import { FormActions } from "@/routes/-components/form-actions"

import type { Customer, DetailProps } from "./appointment-detail-page"
export function PickPersonnelModal({
  detailData: { appointment: a },
  pending,
  options,
  optionsError,
  search,
  onSearch,
  onPanel,
  onUpdateMaster,
  onLinkPersonnel,
  panel,
  availabilityMessage,
  conflicts,
}: DetailProps) {
  const [selected, setSelected] = useState<Customer[]>([])
  if (!a) return null
  const master = panel?.kind === "master"
  const invalid =
    !selected.length ||
    (master && (!!availabilityMessage || selected[0]?.id === a.master.id || conflicts?.has(selected[0]!.id)))
  const choices = options?.filter((o) => master || !a.personnel.some((p) => p.personnelId === o.id))
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (pending || invalid) return
        if (master) onUpdateMaster({ id: a.id, masterId: selected[0]!.id })
        else onLinkPersonnel({ appointmentId: a.id, personnelIds: selected.map((p) => p.id) })
      }}
    >
      {!master && a.personnel.length > 0 && (
        <div>
          <strong>Assigned personnel</strong>
          {a.personnel.map((p) => (
            <div key={p.personnelId}>{p.personnel.name}</div>
          ))}
        </div>
      )}
      <Field>
        <FieldLabel>{master ? "Find master" : "Find personnel to add"}</FieldLabel>
        <Input name="search" type="search" value={search} onValueChange={onSearch} />
      </Field>
      {selected.length > 0 && <strong>Selected · {selected.map((p) => p.name).join(", ")}</strong>}
      <PersonChoices
        choices={choices}
        optionsError={optionsError}
        selected={selected}
        setSelected={setSelected}
        currentMaster={master ? a.master.id : undefined}
        conflicts={conflicts}
      />
      {options?.length === 100 && <small>Showing the first 100 matches. Refine your search.</small>}
      {master && availabilityMessage && <span role="status">{availabilityMessage}</span>}
      <FormActions pending={pending} disabled={invalid} label="Confirm" onClose={() => onPanel(null)} />
    </form>
  )
}

function PersonChoices({
  choices,
  optionsError,
  selected,
  setSelected,
  currentMaster,
  conflicts,
}: {
  choices?: Customer[]
  optionsError: boolean
  selected: Customer[]
  setSelected: (people: Customer[]) => void
  currentMaster?: string
  conflicts?: Set<string>
}) {
  return (
    <div className="personList">
      {optionsError
        ? "Could not load personnel."
        : !choices
          ? "Searching…"
          : !choices.length
            ? "No eligible people found."
            : choices.map((o) => {
                const checked = selected.some((p) => p.id === o.id)
                return currentMaster ? (
                  <Button
                    type="button"
                    key={o.id}
                    disabled={conflicts?.has(o.id)}
                    aria-pressed={checked}
                    onClick={() => setSelected([o])}
                  >
                    {o.name}
                    {currentMaster === o.id ? " · Current" : conflicts?.has(o.id) ? " · Booked" : ""}
                  </Button>
                ) : (
                  <label key={o.id}>
                    <Checkbox
                      name="personnel"
                      value={o.id}
                      aria-label={"Select " + o.name}
                      checked={checked}
                      onCheckedChange={(v) => setSelected(v ? [...selected, o] : selected.filter((p) => p.id !== o.id))}
                    >
                      <CheckboxIndicator>✓</CheckboxIndicator>
                    </Checkbox>
                    {o.name}
                  </label>
                )
              })}
    </div>
  )
}
