import { Progress, ProgressLabel } from "@ui-sdk/react/progress"

export default function Loader() {
  return (
    <Progress value={null} className="routeLoading">
      <ProgressLabel>Loading…</ProgressLabel>
    </Progress>
  )
}
