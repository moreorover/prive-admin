import { z } from "zod/mini"

export const optionalPage = z.optional(z.coerce.number().check(z.int(), z.gte(1)))
export const boundedPage = z._default(z.coerce.number().check(z.int(), z.gte(1), z.lte(1000)), 1)
export const optionalMonth = z.optional(z.string().check(z.regex(/^\d{4}-(0[1-9]|1[0-2])$/)))
