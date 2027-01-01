import { IconPencil, IconSelector } from "@tabler/icons-react"
import { Link, Outlet } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Select, SelectTrigger, SelectContent, SelectList, SelectItem, SelectInput } from "@ui-sdk/react/select"
import { useState } from "react"

import { COUNTRY_LABELS, type Country } from "@/lib/legal-entity"
import { LEGAL_ENTITY_SECTIONS, type LegalEntitySectionValue } from "@/lib/legal-entity-navigation"
import { legalEntityUpdateSchema } from "@/lib/schemas"
import { BackLink } from "@/routes/-components/back-link"

import { DirectoryLayout } from "../../../-components/directory-layout"
import { Editor } from "../../../customers/-components/customer-dialogs"
import "../../-components/entities.css"

type Entity = {
  id: string
  name: string
  type: string
  country: string
  defaultCurrency: string
  registrationNumber: string | null
  vatNumber: string | null
}
type EditProps = {
  savePending: boolean
  saveError?: string
  onEdit: (open: boolean) => void
  onSaveLegalEntity: (values: { id: string; name: string; registrationNumber: string; vatNumber: string }) => void
}
export function LegalEntityLayout({
  isAdmin,
  entity,
  error,
  legalEntities,
  section,
  onSwitch,
  editing,
  ...edit
}: EditProps & {
  isAdmin: boolean
  entity?: Entity
  error?: string
  legalEntities: { id: string; name: string }[]
  section: LegalEntitySectionValue
  onSwitch: (id: string) => void
  editing: boolean
}) {
  return (
    <DirectoryLayout title="Legal entities" isAdmin={isAdmin}>
      <div className="recordPage entityDetail">
        <div className="recordHeading entityHeading">
          <BackLink entity className="entityBack" fallback={<Link to="/legal-entities" />}>
            Legal entities
          </BackLink>
          {entity && !error && (
            <>
              <h1>{entity.name}</h1>
              <div className="entityActions">
                {legalEntities.length > 1 && (
                  <Select<string>
                    value={entity.id}
                    onValueChange={(id) => {
                      if (id && id !== entity.id) onSwitch(id)
                    }}
                  >
                    <SelectTrigger aria-label="Switch legal entity">
                      <IconSelector size={16} />
                      Switch entity
                    </SelectTrigger>
                    <SelectContent sideOffset={4}>
                      {legalEntities.length > 8 && (
                        <SelectInput aria-label="Find legal entity" placeholder="Find entity" />
                      )}
                      <SelectList>
                        {legalEntities.map((option) => (
                          <SelectItem key={option.id} value={option.id} label={option.name}>
                            {option.name}
                          </SelectItem>
                        ))}
                      </SelectList>
                    </SelectContent>
                  </Select>
                )}
                <Button className="primary" onClick={() => edit.onEdit(true)}>
                  <IconPencil size={15} />
                  Edit entity
                </Button>
              </div>
            </>
          )}
        </div>
        {error ? (
          <p className="empty" role="alert">
            {error}
          </p>
        ) : !entity ? (
          <p className="empty" role="status">
            Loading legal entity…
          </p>
        ) : (
          <>
            <div className="entityWorkspace">
              <aside className="recordSummary" aria-label="Legal entity details">
                <dl>
                  {[
                    ["Country", COUNTRY_LABELS[entity.country as Country] ?? entity.country],
                    ["Currency", entity.defaultCurrency],
                    ["Type", entity.type],
                    ["Registration number", entity.registrationNumber],
                    ["VAT number", entity.vatNumber],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || "—"}</dd>
                    </div>
                  ))}
                </dl>
              </aside>
              <div className="entityContent">
                <nav className="entityTabs" aria-label="Legal entity sections">
                  {LEGAL_ENTITY_SECTIONS.map((s) => (
                    <Link
                      key={s.value}
                      to={`/legal-entities/$legalEntityId/${s.value}`}
                      params={{ legalEntityId: entity.id }}
                      aria-current={section === s.value ? "page" : undefined}
                    >
                      {s.label}
                    </Link>
                  ))}
                </nav>
                <Outlet />
              </div>
            </div>
            {editing && <EntityEditor key={entity.id} entity={entity} {...edit} />}
          </>
        )}
      </div>
    </DirectoryLayout>
  )
}

export function EntityEditor({
  entity,
  savePending,
  saveError,
  onEdit,
  onSaveLegalEntity,
}: EditProps & { entity: Entity }) {
  const [values, set] = useState({
    id: entity.id,
    name: entity.name,
    registrationNumber: entity.registrationNumber ?? "",
    vatNumber: entity.vatNumber ?? "",
  })
  const [error, setError] = useState<string>()
  const close = () => onEdit(false)
  return (
    <Editor
      title="Edit legal entity"
      description={entity.name}
      close={close}
      pending={savePending}
      error={error ?? saveError}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const next = {
            ...values,
            name: values.name.trim(),
            registrationNumber: values.registrationNumber.trim(),
            vatNumber: values.vatNumber.trim(),
          }
          const result = legalEntityUpdateSchema.safeParse(next)
          if (!result.success) {
            setError(result.error.issues[0]?.message)
            return
          }
          setError(undefined)
          if (!savePending) onSaveLegalEntity(next)
        }}
      >
        {(["name", "registrationNumber", "vatNumber"] as const).map((key) => (
          <Field key={key}>
            <FieldLabel>
              {{ name: "Name", registrationNumber: "Registration number", vatNumber: "VAT number" }[key]}
            </FieldLabel>
            <Input
              name={key}
              required={key === "name"}
              maxLength={key === "name" ? 120 : 40}
              value={values[key]}
              onValueChange={(v) => set({ ...values, [key]: v })}
            />
          </Field>
        ))}
        <footer>
          <Button type="button" disabled={savePending} onClick={close}>
            Cancel
          </Button>
          <Button className="primary" type="submit" disabled={savePending}>
            {savePending ? "Saving…" : "Save"}
          </Button>
        </footer>
      </form>
    </Editor>
  )
}
