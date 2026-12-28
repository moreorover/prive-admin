import databases from "./d1.json" with { type: "json" }

export const worker = "prive-admin-web-dev"

export function preview(pr: string | undefined) {
  if (!pr || !/^[1-9]\d{0,14}$/.test(pr)) throw Error("Expected a positive PR number")
  const name = `pr-${pr}`
  return {
    name,
    storage: `prive-admin-preview-${name}`,
    origin: `https://${name}-${worker}.moreorover.workers.dev`,
  }
}

export function previewDatabase(id: string | undefined) {
  if (!id || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id) || Object.values(databases).includes(id))
    throw Error("Expected a dedicated preview database ID")
  return id
}
