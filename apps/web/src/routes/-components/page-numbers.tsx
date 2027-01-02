import { Pages } from "../_authenticated/customers/-components/customer-controls"

export function PageNumbers({
  value,
  total,
  onChange,
}: {
  value: number
  total: number
  onChange: (v: number) => void
}) {
  return (
    <div className="opPages">
      <Pages page={value} count={total} size={1} change={onChange} />
    </div>
  )
}
