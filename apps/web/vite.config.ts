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
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Group the static entry graph last so shared loader modules don't each
          // need a preload. Dynamic route and component imports stay separate.
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "zod", test: /node_modules[\\/]zod[\\/]v4[\\/]mini[\\/]/ },
            { name: "agent", test: /apps[\\/]web[\\/]src[\\/]ui-sdk-agent\.ts$/ },
            { name: "app", test: /apps[\\/]web[\\/]src[\\/]main\.tsx$/ },
          ],
        },
      },
    },
  },
  server: {
    host: "localhost",
    port: 3001,
    strictPort: true,
  },
  resolve: {
    tsconfigPaths: true,
  },
})
