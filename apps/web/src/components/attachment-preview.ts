export type AttachmentPreview = {
  id: string
  originalName: string
  contentType: string
}

export function attachmentPreviewUrl(attachment: Pick<AttachmentPreview, "id">) {
  return `/api/statement-attachments/preview?id=${encodeURIComponent(attachment.id)}`
}
