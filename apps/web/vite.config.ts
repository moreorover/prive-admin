import { cloudflare } from "@cloudflare/vite-plugin"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig, lazyPlugins } from "vite-plus"

import "./cloudflare.config.ts"

export default defineConfig({
  define: {
    __PRODUCTION_ORIGIN__: JSON.stringify(
      process.env.PRODUCTION_DOMAIN ? `https://${process.env.PRODUCTION_DOMAIN}` : "",
    ),
  },
  plugins: lazyPlugins(() => [
    cloudflare(),
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
    }),
    viteReact({
      compiler: true,
    }),
  ]),
  server: {
    host: "localhost",
    port: 3001,
    strictPort: true,
  },
  resolve: {
    tsconfigPaths: true,
  },
})
