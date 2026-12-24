import { Button } from "@ui-sdk/react/button"

export function FormActions({
  pending,
  disabled,
  onClose,
  label = "Save changes",
}: {
  pending: boolean
  disabled?: boolean
  onClose: () => void
  label?: string
}) {
  return (
    <footer>
      <Button type="button" disabled={pending} onClick={onClose}>
        Cancel
      </Button>
      <Button className="primary" type="submit" disabled={disabled || pending}>
        {pending ? "Saving…" : label}
      </Button>
    </footer>
  )
}
