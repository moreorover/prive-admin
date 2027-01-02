import type { ZodType } from "zod"

import { useState, type SubmitEvent } from "react"

export function useFields<T extends object>(initial: T, schema?: ZodType) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({})
  function set<K extends keyof T>(name: K, value: T[K]) {
    setValues((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => (previous[name] ? { ...previous, [name]: undefined } : previous))
  }
  function field<K extends keyof T>(name: K) {
    return { value: values[name], error: errors[name], onChange: (value: T[K]) => set(name, value) }
  }
  function submit(save: (values: T) => void) {
    return (event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault()
      const result = schema?.safeParse(values)
      if (result && !result.success) {
        const next: Partial<Record<keyof T, string>> = {}
        for (const issue of result.error.issues) {
          const key = issue.path[0] as keyof T
          if (next[key] === undefined) next[key] = issue.message
        }
        setErrors(next)
        const form = event.currentTarget
        requestAnimationFrame(() => {
          form
            .querySelector<HTMLElement>(
              '[data-slot="field"][data-invalid] :is(input,textarea,button):not(:disabled, [type=hidden])',
            )
            ?.focus()
        })
        return
      }
      setErrors({})
      save(values)
    }
  }
  return { values, errors, field, set, submit }
}
