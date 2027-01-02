function revealError(element: HTMLParagraphElement | null) {
  element?.scrollIntoView({ block: "nearest" })
}
export function FormError({ message }: { message?: string }) {
  return message ? (
    <p ref={revealError} role="alert">
      {message}
    </p>
  ) : null
}
