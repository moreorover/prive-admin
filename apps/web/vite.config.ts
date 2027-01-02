import { cloudflare } from "@cloudflare/vite-plugin"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig, lazyPlugins } from "vite-plus"

import "./cloudflare.config.ts"
import { inlineEntry } from "./src/tooling/inline-entry"

// These helpers load together. Keep their transitive dependencies in the shared
// graph so simple controls never pull in the entire popup implementation.
function uiGroup(name: string, modules: RegExp) {
  return {
    name,
    includeDependenciesRecursively: false,
    test(id: string) {
      const path = id.replaceAll("\\", "/").split("/@ui-sdk/").at(-1)
      return !!path && modules.test(path)
    },
  }
}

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
  environments: {
    client: {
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
                uiGroup("ui-shortcuts", /^core\/dist\/foundation\/shortcuts\//),
                uiGroup("ui-typeahead", /^core\/dist\/foundation\/text\/(match|typeahead)\.js$/),
                uiGroup(
                  "ui-dialog",
                  /^(react\/dist\/dialog(-parts)?|core\/dist\/(components\/dialog\/dialog[\w-]*|foundation\/platform\/(field|keyboard)))\.js$/,
                ),
                uiGroup(
                  "ui-popup",
                  /^(react\/dist\/popup|core\/dist\/foundation\/text\/(accessible-name|apart|labels))\.js$/,
                ),
              ],
            },
          },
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
