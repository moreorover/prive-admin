import { createToaster } from "@ui-sdk/react/toast"

export const toaster = createToaster()
const types = { green: "success", red: "error", yellow: "warning" } as const
export function showToast({ message, color, id }: { id?: string; message?: string; color: keyof typeof types }) {
  toaster(message || "Something went wrong", { id, type: types[color], duration: color === "green" ? 3500 : 6500 })
}
