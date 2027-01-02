import { IconFileDescription } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { useState } from "react"

import Loader from "@/components/loader"
import { EmptyState, LoadError } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { COUNTRY_LABELS, type Country } from "@/lib/legal-entity"
import { LEGAL_ENTITY_SECTIONS } from "@/lib/legal-entity-navigation"

import { DirectoryLayout } from "../../-components/directory-layout"
import { SearchBox } from "../../customers/-components/customer-controls"
import "./entity-directory.css"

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
  initialSearch = "",
  onSearch,
  isAdmin,
  entities,
  loading,
  error,
  unassignedCount,
}: {
  initialSearch?: string
  onSearch?: (value: string) => void
  isAdmin: boolean
  entities: Entity[]
  loading: boolean
  error?: string
  unassignedCount: number
}) {
  const [search, setDraft] = useState(initialSearch)
  function setSearch(value: string) {
    setDraft(value)
    onSearch?.(value)
  }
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
      <div className="entityDirectory">
        <div className="pageHeading entityToolbar">
          <h1>
            Legal entities <span role="status">{rows.length}</span>
          </h1>
          <SearchBox
            resource="legal entities"
            placeholder="Search name, country or tax ID"
            value={search}
            change={setSearch}
          />
          {unassignedCount > 0 && (
            <Link className="entityDocs" to="/documents" search={{ status: "unassigned", page: 1 }}>
              <IconFileDescription size={16} />
              Unassigned documents <b>{unassignedCount}</b>
            </Link>
          )}
        </div>
        {loading ? (
          <Loader label="Loading legal entities…" />
        ) : error ? (
          <LoadError>Could not load legal entities.</LoadError>
        ) : !rows.length ? (
          <EmptyState>
            {entities.length ? "No matching legal entities" : "No legal entities"}
            {search && <Button onClick={() => setSearch("")}>Clear search</Button>}
          </EmptyState>
        ) : (
          <table aria-label="Legal entities">
            <thead>
              <tr>
                <th scope="col">Entity</th>
                <th scope="col">Country</th>
                <th scope="col">Registration number</th>
                <th scope="col">VAT number</th>
                <th scope="col">Sections</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} {...clickableRow} data-return-row={e.id}>
                  <th scope="row">
                    <Link
                      data-row-action=""
                      to="/legal-entities/$legalEntityId/overview"
                      params={{ legalEntityId: e.id }}
                    >
                      {e.name}
                    </Link>
                    <small>{e.type}</small>
                  </th>
                  <td>
                    {COUNTRY_LABELS[e.country as Country] ?? e.country}
                    <small>{e.defaultCurrency}</small>
                  </td>
                  <td>
                    <small>Registration number</small>
                    {e.registrationNumber || "—"}
                  </td>
                  <td>
                    <small>VAT number</small>
                    {e.vatNumber || "—"}
                  </td>
                  <td>
                    <nav aria-label={e.name}>
                      {LEGAL_ENTITY_SECTIONS.map((s) => (
                        <Link
                          key={s.value}
                          to={`/legal-entities/$legalEntityId/${s.value}`}
                          params={{ legalEntityId: e.id }}
                        >
                          {s.label}
                        </Link>
                      ))}
                    </nav>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DirectoryLayout>
  )
}
