import { createFileRoute, redirect } from "@tanstack/react-router"
import { z } from "zod"

export const Route = createFileRoute("/ui-sdk-preview")({
  validateSearch: z.object({ date: z.iso.date().optional() }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/appointments", search, replace: true })
  },
})
