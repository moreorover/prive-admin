import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { DialogClose } from "@ui-sdk/react/dialog"
import { Input } from "@ui-sdk/react/input"
import dayjs from "dayjs"

import { DialogFrame } from "@/routes/-components/dialog-frame"
import { FormError } from "@/routes/-components/form-error"
import { FormField } from "@/routes/-components/form-field"

import { busyTimes, type Draft, type Visit, type Person } from "../-data/desk"
import { ChoiceField } from "./desk-choice"
import { StartTimePicker } from "./start-time-picker"

export type Editor = {
  draft?: Draft
  change: (draft?: Draft) => void
  customers: Person[]
  masters: Person[]
  salons: Person[]
  search: string
  setSearch: (search: string) => void
  searching: boolean
  more: boolean
  error?: string
  pending: boolean
  submit: (draft: Draft) => void
}

export default function BookingEditor({ active, visits, editor }: { active: Draft; visits: Visit[]; editor: Editor }) {
  const { change, pending } = editor
  const { original: visit, date } = active
  return (
    <DialogFrame
      title={<>{visit ? "Edit" : "New"} appointment</>}
      description={dayjs(date).format("dddd, D MMMM YYYY")}
      pending={pending}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (!pending) editor.submit(active)
        }}
      >
        <FormField label="Appointment name">
          <Input required pattern=".*\S.*" value={active.name} onValueChange={(name) => change({ ...active, name })} />
        </FormField>
        {visit ? (
          <div>
            Client: <strong>{visit.client.name}</strong>
            <br />
            Salon: {visit.salon.name}
          </div>
        ) : (
          <>
            <ChoiceField
              label="Client"
              placeholder="Choose client"
              value={active.client}
              options={editor.customers}
              remote={editor}
              change={(client) => change({ ...active, client })}
            />
            <ChoiceField
              label="Salon"
              placeholder="Choose salon"
              value={active.salon}
              options={editor.salons}
              change={(salon) => change({ ...active, salon })}
            />
          </>
        )}
        <ChoiceField
          label="Master"
          placeholder="Choose master"
          value={active.master}
          options={editor.masters}
          change={(master) => change({ ...active, master })}
        />
        <StartTimePicker
          value={active.time}
          busy={busyTimes(active, visits)}
          onChange={(time) => change({ ...active, time })}
        />
        <FormError message={editor.error} />
        <footer>
          {visit && (
            <Button
              render={
                <Link
                  data-return-row={visit.id}
                  aria-label="View details"
                  to="/appointments/$appointmentId"
                  params={{ appointmentId: visit.id }}
                />
              }
            >
              View details
            </Button>
          )}
          <DialogClose type="button" disabled={pending}>
            Cancel
          </DialogClose>
          <Button
            type="submit"
            className="primary"
            aria-busy={pending}
            data-agent-confirm="Saves this appointment to the salon schedule"
            disabled={pending || !active.client || !active.salon || !active.master}
          >
            {pending ? "Saving…" : "Save appointment"}
          </Button>
        </footer>
      </form>
    </DialogFrame>
  )
}
