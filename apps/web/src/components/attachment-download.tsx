import { IconDownload } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"

import { type AttachmentPreview, attachmentPreviewUrl } from "./attachment-preview"

export function AttachmentDownload({ file }: { file: Pick<AttachmentPreview, "id" | "originalName"> }) {
  return (
    <Button
      className="opLink attachmentDownload"
      render={
        <a
          aria-label={`Download ${file.originalName}`}
          href={`${attachmentPreviewUrl(file)}&download=1`}
          target="_blank"
          rel="noopener noreferrer"
        />
      }
    >
      <IconDownload size={14} aria-hidden />
      Download
    </Button>
  )
}
