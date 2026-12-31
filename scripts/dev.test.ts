import { spawnSync } from "node:child_process"
import { mkdtempDisposableSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { expect, it } from "vite-plus/test"

function start(file?: string, denied = false) {
  using dir = mkdtempDisposableSync(join(tmpdir(), "prive-dev-"))
  if (file) writeFileSync(join(dir.path, file), "BETTER_AUTH_SECRET=stale")
  const stub = (name: string, script: string) =>
    writeFileSync(join(dir.path, name), "#!/bin/sh\nset -eu\n" + script, { mode: 0o700 })
  stub("vp", 'test "$*" = "run db:migrate:local" && test -z "${BETTER_AUTH_SECRET-}" && echo migrated')
  stub(
    "op",
    `
    test "$*" = "run -- cf dev"
    test "$BETTER_AUTH_SECRET" = "op://prive-admin/prive-admin-cloudflare-dev/better-auth/BETTER_AUTH_SECRET"
    test "$DENIED" = false || exit 1
    shift 2
    export BETTER_AUTH_SECRET=resolved
    exec "$@"
  `,
  )
  stub("cf", 'test "$*" = dev && test "$BETTER_AUTH_SECRET" = resolved && echo started')
  return spawnSync("/bin/sh", [join(import.meta.dirname, "dev.sh")], {
    cwd: dir.path,
    env: { PATH: dir.path, BETTER_AUTH_SECRET: "stale", DENIED: String(denied) },
    encoding: "utf8",
  })
}

it("runs migrations before injecting the development secret into cf dev", () => {
  const result = start()
  expect(result.status).toBe(0)
  expect(result.stdout).toBe("migrated\nstarted\n")
})

it("stops when 1Password denies access", () => {
  const result = start(undefined, true)
  expect(result.status).toBe(1)
  expect(result.stdout).toBe("migrated\n")
})

it.each([".dev.vars", ".dev.vars.development"])("rejects a conflicting %s", (file) => {
  const result = start(file)
  expect(result.status).toBe(1)
  expect(result.stderr).toContain(file)
  expect(result.stdout).toBe("")
})
