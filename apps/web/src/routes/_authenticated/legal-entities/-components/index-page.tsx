import { IconFileDescription } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { useState } from "react"

import { COUNTRY_LABELS, type Country } from "@/lib/legal-entity"
import { LEGAL_ENTITY_SECTIONS } from "@/lib/legal-entity-navigation"

import { DirectoryLayout } from "../../-components/directory-layout"
import { SearchBox } from "../../customers/-components/customer-controls"
import "./entities.css"

type Entity = {
  id: string
  name: string
  country: string
  type: string
  defaultCurrency: string
  registrationNumber: string | null
  vatNumber: string | null
}
export function LegalEntitiesIndex({
  isAdmin,
  entities,
  loading,
  error,
  unassignedCount,
}: {
  isAdmin: boolean
  entities: Entity[]
  loading: boolean
  error?: string
  unassignedCount: number
}) {
  const [search, setSearch] = useState("")
  const rows = entities.filter((e) =>
    [
      e.name,
      e.country,
      COUNTRY_LABELS[e.country as Country],
      e.type,
      e.defaultCurrency,
      e.registrationNumber,
      e.vatNumber,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  )
  return (
    <DirectoryLayout title="Legal entities" isAdmin={isAdmin}>
      <div className="entities">
        <div className="title">
          <h1>Legal entities</h1>
          {unassignedCount > 0 && (
            <Link className="entityDocs" to="/documents" search={{ status: "unassigned", page: 1 }}>
              <IconFileDescription size={16} />
              Unassigned documents <b>{unassignedCount}</b>
            </Link>
          )}
        </div>
        <div className="customerTools">
          <SearchBox resource="legal entities" value={search} change={setSearch} />
          <span role="status">
            {rows.length} {rows.length === 1 ? "entity" : "entities"}
          </span>
        </div>
        <div className="records">
          <div className="entityRow entityHead">
            <span>Legal entity</span>
            <span>Country</span>
            <span>Currency</span>
            <span>Sections</span>
          </div>
          {loading ? (
            <p role="status">Loading legal entities…</p>
          ) : error ? (
            <p role="alert">Unable to load legal entities. {error}</p>
          ) : !rows.length ? (
            <p>{entities.length ? "No matching legal entities" : "No legal entities"}</p>
          ) : (
            rows.map((e) => (
              <div key={e.id} className="entityRow">
                <div>
                  <Link to="/legal-entities/$legalEntityId/overview" params={{ legalEntityId: e.id }}>
                    <strong>{e.name}</strong>
                  </Link>
                  <small>
                    {e.type}
                    {e.registrationNumber && " · " + e.registrationNumber}
                  </small>
                </div>
                <span>{COUNTRY_LABELS[e.country as Country] ?? e.country}</span>
                <span>{e.defaultCurrency}</span>
                <nav aria-label={e.name}>
                  {LEGAL_ENTITY_SECTIONS.map((section) => (
                    <Link
                      key={section.value}
                      to={`/legal-entities/$legalEntityId/${section.value}`}
                      params={{ legalEntityId: e.id }}
                    >
                      {section.label}
                    </Link>
                  ))}
                </nav>
              </div>
            ))
          )}
        </div>
      </div>
    </DirectoryLayout>
  )
}
