import { text } from "node:stream/consumers"

// Hono CLI 1.0 exits successfully even when individual expectations fail.
const output = await text(process.stdin)
process.stdout.write(output)
const result = JSON.parse(output)
if (!result.ok || !result.data.summary.total || result.data.summary.failed !== 0) {
  process.exitCode = 1
}
