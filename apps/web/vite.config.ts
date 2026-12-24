import { cloudflare } from "@cloudflare/vite-plugin"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig, lazyPlugins } from "vite-plus"

import "./cloudflare.config.ts"
import { inlineEntry } from "./src/tooling/inline-entry"

export default defineConfig({
  define: {
    __PRODUCTION_ORIGIN__: JSON.stringify(
      process.env.PRODUCTION_DOMAIN ? `https://${process.env.PRODUCTION_DOMAIN}` : "",
    ),
  },
  plugins: lazyPlugins(() => [
    cloudflare(),
    {
      name: "inline-entry",
      apply: "build",
      transformIndexHtml: {
        order: "post",
        handler(html, { chunk }) {
          return inlineEntry(html, chunk)
        },
      },
    },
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
          // Group the entry graph before the lazy workspace so shared loaders don’t
          // need individual preloads. Keep page and dialog imports separate.
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "zod", test: /node_modules[\\/]zod[\\/]v4[\\/]mini[\\/]/ },
            { name: "app", test: /apps[\\/]web[\\/]src[\\/]main\.tsx$/ },
            { name: "workspace", test: /_authenticated[\\/]-components[\\/]route-page\.tsx$/ },

            // Keep form dependencies together without pulling dialog code into list views.
            { name: "ui-input", test: /@ui-sdk[\\/]react[\\/]dist[\\/]input\.js$/ },
            { name: "ui-field", test: /@ui-sdk[\\/]react[\\/]dist[\\/]field\.js$/ },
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
