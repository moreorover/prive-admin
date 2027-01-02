export function dateRangeError(from?: string | null, to?: string | null) {
  return from && to && from > to ? "The end date must be on or after the start date." : undefined
}
