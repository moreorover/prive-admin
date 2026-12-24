import { ClientDate } from "@/components/client-date"
import { useLocale } from "@/lib/locale-context"
import { HeadingBar, Panel } from "@/routes/-components/console-layout"

export function SettingsPage() {
  const { locale, timeZone } = useLocale()

  return (
    <div className="opScreen">
      <HeadingBar title="Settings" description="Read-only workspace preferences detected from your browser." />
      <Panel title="Locale & timezone" description="Used to format dates, times and currency throughout the app.">
        <div className="opStack">
          <Row label="Locale" value={locale} />
          <Row label="Timezone" value={timeZone} />
          <Row label="Date preview" value={<ClientDate date={new Date()} />} />
          <Row label="Date + time preview" value={<ClientDate date={new Date()} showTime />} />
        </div>
      </Panel>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="opBetween">
      <span className="opMuted">{label}</span>
      <span>{value}</span>
    </div>
  )
}
