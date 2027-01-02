import { createFileRoute, redirect } from "@tanstack/react-router"
import { z } from "zod/mini"

export const Route = createFileRoute("/ui-sdk-preview")({
  validateSearch: z.object({ date: z.optional(z.iso.date()) }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/appointments", search, replace: true })
  },
})
