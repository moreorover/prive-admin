import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { salonSchema } from "@/lib/schemas"
import { useFields } from "@/lib/use-fields"
import { Entry } from "@/routes/-components/console-fields"
import { HeadingBar, Panel } from "@/routes/-components/console-layout"

import type { salonReturn } from "../-data/salon-data"

type Back = ReturnType<typeof salonReturn>
type SalonValues = { id?: string; name: string; address: string }
type SalonRecord = { id: string; name: string; address: string | null }

export function SalonCreate({
  back,
  createPending,
  onCreate,
}: {
  back: Back
  createPending: boolean
  onCreate: (values: SalonValues) => void
}) {
  return (
    <SalonForm back={back} key="new" title="New salon" salon={undefined} pending={createPending} onSubmit={onCreate} />
  )
}

export function SalonEdit({
  back,
  salonId,
  salon,
  updatePending,
  onUpdate,
}: {
  back: Back
  salonId: string
  salon: SalonRecord | undefined
  updatePending: boolean
  onUpdate: (values: SalonValues) => void
}) {
  return (
    <SalonForm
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
  title,
  salon,
  pending,
  onSubmit,
}: {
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
    <div className="opScreen">
      <HeadingBar title={title} description="Workspace location and address." />
      <Panel>
        <form onSubmit={form.submit(onSubmit)}>
          <div className="opStack">
            <Entry label="Name" required={true} {...form.field("name")} />
            <Entry label="Address" {...form.field("address")} />
            <div className="opEnd">
              <Link {...back} className="opLink">
                Cancel
              </Link>
              <Button type="submit" disabled={pending} aria-busy={pending} className="primary">
                Save
              </Button>
            </div>
          </div>
        </form>
      </Panel>
    </div>
  )
}
