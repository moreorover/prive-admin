import { app } from "./app"

declare const __PRODUCTION_ORIGIN__: string

// Version URLs can reach production bindings even before traffic promotion.
export default {
  fetch(...args: Parameters<typeof app.fetch>) {
    if (new URL(args[0].url).origin !== __PRODUCTION_ORIGIN__) return new Response(null, { status: 404 })
    return app.fetch(...args)
  },
}
