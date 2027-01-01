import { Button } from "@ui-sdk/react/button"

export function FormActions({
  pending,
  disabled,
  onClose,
  label = "Save changes",
  cancelLabel = "Cancel",
}: {
  pending: boolean
  disabled?: boolean
  onClose: () => void
  label?: string
  cancelLabel?: string
}) {
  return (
    <footer aria-live="polite">
      <Button type="button" disabled={pending} onClick={onClose}>
        {cancelLabel}
      </Button>
      <Button className="primary" type="submit" aria-busy={pending} disabled={disabled || pending}>
        {pending ? "Saving…" : label}
      </Button>
    </footer>
  )
}
