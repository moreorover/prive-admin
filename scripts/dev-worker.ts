import assert from "node:assert/strict"

import { worker } from "../apps/web/preview.ts"
import { cf } from "./cf.ts"
import { verifyWorker } from "./verify-worker.ts"

const { GITHUB_SHA, BETTER_AUTH_SECRET } = process.env
assert(GITHUB_SHA && BETTER_AUTH_SECRET, "Missing dev commit or auth secret")
const { stdout, stderr } = cf(
  ["deploy", "--prebuilt", "--mode", "dev", "--worker", worker, "--no-provision", "--tag", GITHUB_SHA.slice(0, 12)],
  BETTER_AUTH_SECRET,
)
console.log(stdout, stderr)
await verifyWorker(`https://${worker}.moreorover.workers.dev`)
