import { env } from "@prive-admin-tanstack/env/server"

// "hono routes" stubs cloudflare:workers. Better Auth reads these URLs at import time.
env.CORS_ORIGIN ??= "http://localhost:3001"
env.BETTER_AUTH_URL ??= "http://localhost:3000"

export default (await import("./src/index")).default
