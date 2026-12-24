import { useState } from "react"

export function useSearchDraft(value: string, navigation: { isPending: () => boolean }) {
  const [previous, setPrevious] = useState(value)
  const [draft, setDraft] = useState(value)
  if (previous !== value) {
    setPrevious(value)
    if (!navigation.isPending()) setDraft(value)
  }
  return [draft, setDraft] as const
}
