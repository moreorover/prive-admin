import { cloudflare } from "@cloudflare/vite-plugin"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig, lazyPlugins } from "vite-plus"

import { productionOrigin } from "./cloudflare.config.ts"

export default defineConfig({
  define: { __PRODUCTION_ORIGIN__: JSON.stringify(productionOrigin) },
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
