import { z } from "zod/mini"

import { trpc } from "@/utils/trpc"

export function salonQueryOptions(salonId: string) {
  return trpc.salons.get.queryOptions({ id: salonId })
}

export const salonSearch = z.object({ entityId: z.optional(z.string()) })

export function salonReturn(entityId?: string) {
  return entityId
    ? { to: "/legal-entities/$legalEntityId/salons" as const, params: { legalEntityId: entityId } }
    : { to: "/legal-entities" as const }
}
