export const serverUrl =
  import.meta.env.MODE === "development" ||
  import.meta.env.MODE === "dev" ||
  import.meta.env.MODE === "preview" ||
  import.meta.env.MODE === "prod"
    ? ""
    : (import.meta.env.VITE_SERVER_URL ?? "")

export function apiUrl(path: string, origin = serverUrl) {
  if (!origin) return path
  return `${origin.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`
}
