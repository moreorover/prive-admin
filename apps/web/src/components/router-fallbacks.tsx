import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router"

import { AccessLayout } from "@/routes/-components/access-layout"

import { LoadError } from "./page-state"
export function NotFoundPage() {
  return (
    <AccessLayout>
      <h1>Page not found</h1>
      <p>This address is unavailable. Check the link or return to the dashboard.</p>
      <Link to="/dashboard">Back to dashboard</Link>
    </AccessLayout>
  )
}

export function PageFailure({ reset }: ErrorComponentProps) {
  const router = useRouter()
  const boundary = useQueryErrorResetBoundary()
  return (
    <section className="pageFailure">
      <LoadError
        onRetry={() => {
          boundary.reset()
          void router.invalidate().then(reset)
        }}
      >
        Could not load this page.
      </LoadError>
      <a href="/dashboard">Back to dashboard</a>
    </section>
  )
}
