import { Link } from "@tanstack/react-router"

import { AccessLayout } from "@/routes/-components/access-layout"

export function NotFoundPage() {
  return (
    <AccessLayout>
      <h1>Page not found</h1>
      <p>This address is unavailable. Check the link or return to the dashboard.</p>
      <Link to="/dashboard">Back to dashboard</Link>
    </AccessLayout>
  )
}
