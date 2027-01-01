import { IconChevronDown } from "@tabler/icons-react"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible"
import { useState, type ReactNode } from "react"

import { Switcher } from "../../../-components/switcher"

const choices = [
  { value: "inline", label: "Inline" },
  { value: "inspector", label: "Inspector" },
  { value: "document", label: "Document" },
]
const key = "appointment-layout-preview"

function initialLayout() {
  if (import.meta.env.DEV && typeof window !== "undefined") {
    try {
      const saved = window.sessionStorage.getItem(key)
      if (saved && choices.some((item) => item.value === saved)) return saved
    } catch {
      return "inline"
    }
  }
  return "inline"
}

export function useAppointmentLayout() {
  const [layout, setLayout] = useState(initialLayout)
  function change(next: string) {
    setLayout(next)
    try {
      window.sessionStorage.setItem(key, next)
    } catch {
      // The preview still works when browser storage is blocked.
    }
  }
  return {
    layout,
    switcher: import.meta.env.DEV && (
      <div className="visitPreview">
        <Switcher label="Appointment layout" value={layout} data={choices} onChange={change} />
      </div>
    ),
  }
}

export function VisitInspector({ children, client }: { children: ReactNode; client: string }) {
  return (
    <Collapsible
      className="visitInspector"
      defaultOpen={typeof window === "undefined" || !window.matchMedia("(max-width: 900px)").matches}
    >
      <CollapsibleTrigger>
        <span>Appointment details</span>
        <strong>{client}</strong>
        <IconChevronDown size={16} />
      </CollapsibleTrigger>
      <CollapsiblePanel>{children}</CollapsiblePanel>
    </Collapsible>
  )
}
