import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog"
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
  onRemovePersonnel,
  panel,
  availabilityMessage,
  conflicts,
}: DetailProps) {
  const [selected, setSelected] = useState<Customer[]>([])
  if (!a) return null
  const master = panel?.kind === "master"
  const invalid =
    !selected.length || (master && unavailableMaster(selected[0]!.id, a.master.id, availabilityMessage, conflicts))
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
      {!master && <AssignedPersonnel people={a.personnel} pending={pending} onRemovePersonnel={onRemovePersonnel} />}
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
      <FormActions
        pending={pending}
        disabled={invalid}
        label={master ? "Confirm" : "Add selected"}
        cancelLabel={master || selected.length ? "Cancel" : "Close"}
        onClose={() => onPanel(null)}
      />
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

function RemoveAssignment({ name, pending, remove }: { name: string; pending: boolean; remove: () => void }) {
  return (
    <AlertDialog
      onOpenChange={(open, details) => {
        if (!open && !pending && details.returnValue === "confirm") remove()
      }}
    >
      <AlertDialogTrigger
        className="removeAssignment"
        type="button"
        disabled={pending}
        aria-label={"Remove " + name + " from appointment"}
      >
        Remove
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Remove from personnel?</AlertDialogTitle>
        <AlertDialogDescription>
          {name} will leave the personnel list for this appointment. Other roles, existing transactions and totals will
          stay unchanged.
        </AlertDialogDescription>
        <footer>
          <AlertDialogClose type="button">Cancel</AlertDialogClose>
          <AlertDialogClose
            type="button"
            className="danger"
            value="confirm"
            data-agent-confirm={"Remove " + name + " from appointment"}
          >
            Remove
          </AlertDialogClose>
        </footer>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function AssignedPersonnel({
  people,
  pending,
  onRemovePersonnel,
}: Pick<DetailProps, "pending" | "onRemovePersonnel"> & {
  people: NonNullable<DetailProps["detailData"]["appointment"]>["personnel"]
}) {
  if (!people.length) return null
  return (
    <div>
      <strong>Assigned personnel</strong>
      {people.map((p) => (
        <div key={p.personnelId} className="assignedPerson">
          <span>{p.personnel.name}</span>
          <RemoveAssignment name={p.personnel.name} pending={pending} remove={() => onRemovePersonnel(p.personnelId)} />
        </div>
      ))}
    </div>
  )
}
function unavailableMaster(id: string, current: string, availabilityMessage?: string, conflicts?: Set<string>) {
  return !!availabilityMessage || id === current || conflicts?.has(id)
}
