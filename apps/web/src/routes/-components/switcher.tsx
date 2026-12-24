import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"

export function Switcher({
  label,
  data,
  value,
  onChange,
}: {
  label: string
  data: { label: string; value: string }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <SegmentedControl
      aria-label={label}
      value={value}
      onValueChange={(v) => {
        if (typeof v === "string") onChange(v)
      }}
    >
      <SegmentedControlIndicator />
      {data.map((i) => (
        <SegmentedControlItem key={i.value} value={i.value}>
          {i.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
