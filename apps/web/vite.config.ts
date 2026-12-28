import { cloudflare } from "@cloudflare/vite-plugin"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig, lazyPlugins } from "vite-plus"

export default defineConfig(({ mode }) => ({
  plugins: lazyPlugins(() => [
    // Alchemy still builds the standalone client in production mode.
    ...(mode === "development" || mode === "dev" || mode === "preview" || mode === "prod" ? [cloudflare()] : []),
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
}))
