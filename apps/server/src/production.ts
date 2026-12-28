import { app } from "./app"

// Version URLs can reach production bindings even before traffic promotion.
export default {
  fetch(...args: Parameters<typeof app.fetch>) {
    if (new URL(args[0].url).origin !== "https://prive.salon") return new Response(null, { status: 404 })
    return app.fetch(...args)
  },
}
