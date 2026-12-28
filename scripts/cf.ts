import { spawnSync } from "node:child_process"
import { join, resolve } from "node:path"

export const web = resolve(import.meta.dirname, "../apps/web")

export function cf(args: string[]) {
  const result = spawnSync(join(web, "node_modules/.bin/cf"), args, {
    cwd: web,
    env: {
      ...process.env,
      BETTER_AUTH_SECRET: undefined,
      NO_COLOR: "1",
    },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 16 * 1024 * 1024,
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    if (args[0] === "previews" && args[1] === "delete") {
      const { error } = JSON.parse(result.stderr)
      if (error?.status === 404 && error.errors?.[0]?.code === 10025) return { stdout: "", stderr: "" }
    }
    throw Error(result.stderr || "Cloudflare CLI failed")
  }
  return { stdout: result.stdout, stderr: result.stderr }
}

export function cfJson(...args: string[]) {
  const { stdout } = cf(args)
  return stdout.trim() ? JSON.parse(stdout) : undefined
}
