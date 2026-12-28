<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## API Governance

Backend capability must be modeled first as an application service in `packages/application/src/services`.

tRPC routers are transport adapters, not UI-specific backend-for-frontend endpoints. New procedures should be named around domain resources and stable use cases, usually `list`, `get`, `create`, `update`, `delete`, or domain verbs such as `assign`, `unassign`, `importCsv`, and `recalculatePrices`.

Collection reads should use a single `list` procedure with resource-oriented filters instead of separate procedures for each filtered subset. List procedures must return the standard paged response envelope and use the backend default `pageSize` of 10 when the caller does not provide one.

Do not add procedures named after pages, components, drawers, tabs, or UI workflows unless the same use case is first modeled as an application service and the API naming is reviewed.

Do not create REST/Hono adapters solely to satisfy this rule. Keep using tRPC for the internal web app unless a task explicitly asks for REST endpoints or HTTP-specific behavior such as uploads, downloads, redirects, streaming, caching semantics, or third-party integration.

## Hono CLI

For changes to the Worker or HTTP routes, read [.agents/skills/hono/SKILL.md](.agents/skills/hono/SKILL.md). Use the pinned server dev dependency through Vite+. Skip the skill's install and scaffolding examples in this existing workspace.

Run these commands from `apps/server` after `vp install` at the repository root. The CLI starts and stops Vite automatically for requests. Use the local Worker secret in `apps/web/.dev.vars` for auth flows.

- `vp run hono:routes` lists mounted routes and middleware. The inspection entry supplies local URLs for Better Auth because the CLI stubs Worker bindings during discovery.
- `vp run hono:request /trpc/healthCheck` sends one request to the local Worker. Pass other paths and request flags as needed.
- `vp run hono:smoke` checks the expected responses in `hono.smoke.jsonl`. Run it before and after route changes. Keep this batch independent of seeded data and signed-in sessions.
- For custom flows, use `(cd ../web && ../server/node_modules/.bin/hono batch - --runtime vite)` with JSONL on stdin. Use local test data and keep credentials out of arguments and tracked files.

Requests run from `apps/web` through the unified Cloudflare Vite plugin. The SPA serves `/` and Hono handles `/api` and `/trpc`. Use explicit batch expectations for comparisons. Keep authenticated and service-error regression tests in `apps/server/src/app.test.ts` and `packages/api/src/http/index.test.ts`.

## Frontend Data Ownership

Components must not initiate server reads or mutations. This applies to shared components and route-private `-components`.

Route files and route/page owner modules own server state. Start read queries in TanStack Router loaders when data is needed for route rendering, and use `queryClient.ensureQueryData` or `prefetchQuery` for preload. Put reusable query option builders in route-local `-data` modules when helpful.

Keep route prefetches and rendered queries identical. Define the query options once in a route owner or route-local `-data` module, use that same builder in both the loader and the component, and include every path or search value that changes the query in `loaderDeps`. Do not prefetch a default or stale variant and then render a different query key; that causes duplicate requests and fetch waterfalls on direct links or shared URLs. Leave interaction-only queries, such as dialog options, lazy and gated by their open state.

Start mutations in route/page owners and pass explicit event handlers such as `onCreate`, `onUpdate`, `onDelete`, or `onSubmit` into child components. Pass data, loading state, and error-display state as props when components need to render pending or failure UI. Mutation side effects such as cache invalidation, navigation, notifications, route refreshes, and dialog close/reset behavior belong in the route/page owner.

Add or update architecture tests when introducing route/component structure so `useQuery`, `useMutation`, and route action hooks stay out of component files.

## PR Titles

Use a conventional-commits PR title when opening or editing PRs. Allowed types are `feat`, `fix`, `chore`, `ci`, `docs`, `refactor`, `perf`, `test`, `build`, `style`, and `revert`. Scope is optional, and the subject must start with a letter.
