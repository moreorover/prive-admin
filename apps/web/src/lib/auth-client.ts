import { passkeyClient } from "@better-auth/passkey/client"
import { adminClient, twoFactorClient } from "better-auth/client/plugins"
import { adminAc, userAc } from "better-auth/plugins/admin/access"
import { createAuthClient } from "better-auth/react"

import { serverUrl } from "@/utils/server-url"

export const authClient = createAuthClient({
  baseURL: `${serverUrl}/api/auth`,
  plugins: [
    adminClient({
      roles: {
        admin: adminAc,
        user: userAc,
        receptionist: userAc,
        finance: userAc,
        manager: userAc,
      },
    }),
    passkeyClient(),
    twoFactorClient({ twoFactorPage: "/two-factor" }),
  ],
})
