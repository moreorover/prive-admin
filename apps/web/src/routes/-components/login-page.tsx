import type { ComponentProps } from "react"

import SignInForm from "@/components/sign-in-form"

import { AccessLayout } from "./access-layout"
export function LoginPage({ loading, ...props }: ComponentProps<typeof SignInForm> & { loading: boolean }) {
  return (
    <AccessLayout>
      <h1>Welcome back</h1>
      {loading ? <p role="status">Checking session…</p> : <SignInForm {...props} />}
    </AccessLayout>
  )
}
