import { z } from "zod"

const uploadSchema = z.object({
  file: z.instanceof(File),
  entryId: z.string().min(1).nullable().catch(null),
})

export function parseUpload(form: FormData) {
  // Keep the first field and the existing multipart parser's error behavior.
  return uploadSchema.safeParse({ file: form.get("file"), entryId: form.get("entryId") })
}

// Hono passes repeated query parameters as arrays. The original keyed reads used the first value.
function first(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value
}

export const previewQuery = z.object({
  download: z.preprocess(first, z.string().optional()),
  id: z.preprocess(first, z.string().min(1)),
})

export const exportQuery = z.object({
  year: z.preprocess(first, z.coerce.number().int().min(2000).max(9999)),
  month: z.preprocess(first, z.coerce.number().int().min(1).max(12)),
  bankAccountId: z.preprocess(
    first,
    z
      .string()
      .optional()
      .transform((id) => id || undefined),
  ),
})
