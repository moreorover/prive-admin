import { auth } from "@prive-admin-tanstack/auth"
import { defineMiddleware } from "hono/handler"

type Session = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>

export const requireSession = defineMiddleware<{ Variables: { session: Session } }>(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: "Unauthorized" }, 401)

  c.set("session", session)
  await next()
})
