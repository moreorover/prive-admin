import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { salonSchema } from "@/lib/schemas"
import { useFields } from "@/lib/use-fields"
import { BackLink } from "@/routes/-components/back-link"
import { Entry } from "@/routes/-components/console-fields"
import { FormError } from "@/routes/-components/form-error"

import type { salonReturn } from "../-data/salon-data"

import "./salon.css"

type Back = ReturnType<typeof salonReturn>
type SalonValues = { id?: string; name: string; address: string }
type SalonRecord = { id: string; name: string; address: string | null }

export function SalonCreate({
  back,
  error,
  createPending,
  onCreate,
}: {
  error?: string
  back: Back
  createPending: boolean
  onCreate: (values: SalonValues) => void
}) {
  return (
    <SalonForm
      error={error}
      back={back}
      key="new"
      title="New salon"
      salon={undefined}
      pending={createPending}
      onSubmit={onCreate}
    />
  )
}

export function SalonEdit({
  back,
  error,
  salonId,
  salon,
  updatePending,
  onUpdate,
}: {
  error?: string
  back: Back
  salonId: string
  salon: SalonRecord | undefined
  updatePending: boolean
  onUpdate: (values: SalonValues) => void
}) {
  return (
    <SalonForm
      error={error}
      back={back}
      key={salon?.id ?? salonId}
      title="Edit salon"
      salon={salon}
      pending={updatePending}
      onSubmit={onUpdate}
    />
  )
}

function SalonForm({
  back,
  error,
  title,
  salon,
  pending,
  onSubmit,
}: {
  error?: string
  back: Back
  title: string
  salon: SalonRecord | undefined
  pending: boolean
  onSubmit: (values: SalonValues) => void
}) {
  const form = useFields(
    {
      id: salon?.id,
      name: salon?.name ?? "",
      address: salon?.address ?? "",
    },
    salonSchema,
  )

  return (
    <div className="opScreen recordPage">
      <div className="recordHeading">
        <BackLink className="opLink" fallback={<Link {...back} />}>
          {back.to === "/legal-entities" ? "Legal entities" : "Workspace salons"}
        </BackLink>
        <h1>{title}</h1>
      </div>
      <div className="salonEditor">
        <div>
          <h2>{salon?.name ?? "Salon details"}</h2>
          <p>Workspace location</p>
        </div>
        <form
          onSubmit={form.submit((values) => {
            if (!pending) onSubmit(values)
          })}
        >
          <FormError message={error} />
          <div className="opStack">
            <Entry label="Name" required maxLength={120} {...form.field("name")} />
            <Entry label="Address" maxLength={255} {...form.field("address")} />
            <div className="opEnd">
              <BackLink cancel className="opLink" fallback={<Link {...back} />}>
                Cancel
              </BackLink>
              <Button type="submit" disabled={pending} aria-busy={pending} className="primary">
                {pending ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
