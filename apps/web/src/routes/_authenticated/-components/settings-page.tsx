import { ClientDate } from "@/components/client-date"
import { useLocale } from "@/lib/locale-context"
import { HeadingBar } from "@/routes/-components/console-layout"

import "./account.css"

export function SettingsPage() {
  const { locale, timeZone } = useLocale()

  return (
    <div className="opScreen recordPage">
      <HeadingBar title="Settings" />
      <div className="accountDesk">
        <div className="accountSummary">
          <h2>Locale &amp; timezone</h2>
          <p>Dates and times follow your browser settings.</p>
        </div>
        <dl className="preferences">
          <Row label="Locale" value={locale} />
          <Row label="Timezone" value={timeZone} />
          <Row label="Date preview" value={<ClientDate date={new Date()} />} />
          <Row label="Date + time preview" value={<ClientDate date={new Date()} showTime />} />
        </dl>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
