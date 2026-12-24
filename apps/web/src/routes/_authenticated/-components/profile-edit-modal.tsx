import { Button } from "@ui-sdk/react/button"

import { isCurrency, CURRENCY_OPTIONS, type Currency } from "@/lib/currency"
import { useFields } from "@/lib/use-fields"
import { Entry } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-layout"
import { Pick } from "@/routes/-components/select-field"
type EditUserModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialName: string
  initialCurrency: string
  submitting: boolean
  onUpdate: (values: { name: string; preferredCurrency: Currency }) => Promise<void>
}

export function EditUserModal({
  open,
  onOpenChange,
  initialName,
  initialCurrency,
  submitting,
  onUpdate,
}: EditUserModalProps) {
  const safeInitialCurrency: Currency = initialCurrency === "GBP" || initialCurrency === "EUR" ? initialCurrency : "EUR"
  const form = useFields<{ name: string; preferredCurrency: Currency }>({
    name: initialName,
    preferredCurrency: safeInitialCurrency,
  })

  const handleSubmit = async (values: { name: string; preferredCurrency: Currency }) => {
    await onUpdate(values)
  }

  return (
    <Sheet title="Edit user" opened={open} onClose={() => onOpenChange(false)}>
      <form onSubmit={form.submit(handleSubmit)}>
        <div className="opStack">
          <Entry label="Full Name" required={true} {...form.field("name")} />
          <Pick
            label="Preferred Currency"
            data={CURRENCY_OPTIONS}
            value={form.values.preferredCurrency}
            onChange={(value) => {
              if (isCurrency(value)) form.set("preferredCurrency", value)
            }}
          />
          <Button type="submit" disabled={submitting} aria-busy={submitting} className="primary">
            Update
          </Button>
        </div>
      </form>
    </Sheet>
  )
}
