import type { Auth, BetterAuthOptions, DBAdapter } from "better-auth"

import { passkey } from "@better-auth/passkey"
import { createDb } from "@prive-admin-tanstack/db/client"
import * as schema from "@prive-admin-tanstack/db/schema/auth"
import { env } from "@prive-admin-tanstack/env/server"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { createAuthMiddleware } from "better-auth/api"
import { betterAuth } from "better-auth/minimal"
import { admin } from "better-auth/plugins/admin"
import { twoFactor } from "better-auth/plugins/two-factor"
import { and, eq, ne } from "drizzle-orm"

type AppAuthOptions = BetterAuthOptions & {
  database: (options: BetterAuthOptions) => DBAdapter<BetterAuthOptions>
  trustedOrigins: string[]
  emailAndPassword: {
    enabled: true
    disableSignUp: true
  }
  session: {
    cookieCache: {
      enabled: true
      maxAge: number
    }
  }
  secret: string
  baseURL: string
  advanced: {
    ipAddress: {
      ipAddressHeaders: string[]
    }
  }
  logger: {
    level: "debug"
  }
}

export type AppAuth = Auth<AppAuthOptions>

type NewSession = {
  session: {
    id: string
    ipAddress?: string | null
    userAgent?: string | null
  }
  user: { id: string; email: string; name: string }
}

async function recordNewSession(db: ReturnType<typeof createDb>, newSession: NewSession) {
  const previousSessions = await db
    .select({ ipAddress: schema.session.ipAddress, userAgent: schema.session.userAgent })
    .from(schema.session)
    .where(and(eq(schema.session.userId, newSession.user.id), ne(schema.session.id, newSession.session.id)))

  const isFamiliar = previousSessions.some(
    (session) =>
      session.ipAddress === newSession.session.ipAddress && session.userAgent === newSession.session.userAgent,
  )
  const unfamiliar = previousSessions.length > 0 && !isFamiliar
  const metadata = JSON.stringify({ unfamiliar, previousSessionCount: previousSessions.length })

  await db.insert(schema.authAuditLog).values({
    id: crypto.randomUUID(),
    userId: newSession.user.id,
    sessionId: newSession.session.id,
    action: "session.created",
    status: "success",
    severity: unfamiliar ? "warning" : "info",
    ipAddress: newSession.session.ipAddress ?? null,
    userAgent: newSession.session.userAgent ?? null,
    metadata,
  })

  if (!unfamiliar) return

  const alert = {
    type: "unfamiliar_auth_session",
    user: newSession.user,
    session: {
      id: newSession.session.id,
      ipAddress: newSession.session.ipAddress ?? null,
      userAgent: newSession.session.userAgent ?? null,
    },
    previousSessionCount: previousSessions.length,
  }

  if (env.AUTH_LOGIN_ALERT_WEBHOOK_URL) {
    await fetch(env.AUTH_LOGIN_ALERT_WEBHOOK_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(alert),
    })
    return
  }

  console.warn("Unfamiliar authentication session", alert)
}

export function createAuth(): AppAuth {
  const db = createDb()

  const options: AppAuthOptions = {
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: schema,
    }),
    trustedOrigins: [env.CORS_ORIGIN],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
    },
    plugins: [
      admin(),
      passkey({
        rpName: "Privé",
        rpID: new URL(env.CORS_ORIGIN).hostname,
        origin: env.CORS_ORIGIN,
      }),
      twoFactor({ issuer: "Privé" }),
    ],
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        const newSession = ctx.context.newSession as unknown as NewSession | undefined
        if (!newSession) return

        const isAuthenticationFlow =
          ctx.path.startsWith("/sign-in/") ||
          ctx.path === "/two-factor/verify-totp" ||
          ctx.path === "/two-factor/verify-otp" ||
          ctx.path === "/two-factor/verify-backup-code"

        if (!isAuthenticationFlow) return
        ctx.context.runInBackground(recordNewSession(db, newSession))
      }),
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"],
      },
    },
    logger: {
      level: "debug",
    },
  }

  return betterAuth(options)
}

export const auth = createAuth()
