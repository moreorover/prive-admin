import { isCurrency, CURRENCY_OPTIONS, type Currency } from "@/lib/currency"
import { useFields } from "@/lib/use-fields"
import { useFormRequest } from "@/lib/use-form-request"
import { Entry } from "@/routes/-components/console-fields"
import { Sheet } from "@/routes/-components/console-sheet"
import { FormActions } from "@/routes/-components/form-actions"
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

  const request = useFormRequest()
  const handleSubmit = async (values: { name: string; preferredCurrency: Currency }) => {
    await request.run(() => onUpdate(values))
  }

  return (
    <Sheet
      error={request.error}
      pending={submitting}
      title="Edit profile"
      opened={open}
      onClose={() => onOpenChange(false)}
    >
      <form onSubmit={form.submit(handleSubmit)}>
        <div className="opStack">
          <Entry label="Full name" required={true} {...form.field("name")} />
          <Pick
            label="Preferred currency"
            data={CURRENCY_OPTIONS}
            value={form.values.preferredCurrency}
            onChange={(value) => {
              if (isCurrency(value)) form.set("preferredCurrency", value)
            }}
          />
          <FormActions pending={submitting} onClose={() => onOpenChange(false)} label="Save changes" />
        </div>
      </form>
    </Sheet>
  )
}
