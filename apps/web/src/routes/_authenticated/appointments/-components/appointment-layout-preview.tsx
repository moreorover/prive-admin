import { useState } from "react"

import { Switcher } from "../../../-components/switcher"

const choices = [
  { value: "classic", label: "Classic" },
  { value: "interactive", label: "Interactive" },
  { value: "financial", label: "Financial" },
]
const key = "appointment-layout-preview"

function initialLayout() {
  if (import.meta.env.DEV && typeof window !== "undefined") {
    try {
      const saved = window.sessionStorage.getItem(key)
      if (saved && choices.some((item) => item.value === saved)) return saved
    } catch {
      return "classic"
    }
  }
  return import.meta.env.DEV ? "classic" : "inline"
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
