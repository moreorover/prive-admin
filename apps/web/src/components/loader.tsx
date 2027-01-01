import { Progress, ProgressLabel } from "@ui-sdk/react/progress"

export default function Loader({ label = "Loading…", compact }: { label?: string; compact?: boolean }) {
  return (
    <Progress value={null} className="pageState routeLoading" data-compact={compact || undefined}>
      <ProgressLabel>{label}</ProgressLabel>
    </Progress>
  )
}
