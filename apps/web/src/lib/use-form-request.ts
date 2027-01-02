import { useState } from "react"

export function useFormRequest() {
  const [error, setError] = useState<string>()
  async function run(action: () => Promise<unknown>, onSuccess?: () => void) {
    setError(undefined)
    try {
      await action()
      onSuccess?.()
    } catch (reason) {
      setError((reason instanceof Error && reason.message) || "Could not complete the request. Please try again.")
    }
  }
  return { error, run, reset: () => setError(undefined) }
}
