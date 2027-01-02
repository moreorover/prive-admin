import { IconArrowLeft } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { useContext, type ReactElement } from "react"

import { NavigationContext } from "./navigation-context"

export function BackLink({
  children,
  fallback,
  className,
  entity,
  cancel,
}: {
  children: string
  fallback: ReactElement
  className?: string
  entity?: boolean
  cancel?: boolean
}) {
  const navigation = useContext(NavigationContext)
  const target = entity ? navigation.entityReturn : navigation.returnTo
  return (
    <Button
      className={className}
      render={target ? <a href={target.href} aria-label={cancel ? children : target.label} /> : fallback}
      onClick={(event) => {
        if (
          !target ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.defaultPrevented
        )
          return
        event.preventDefault()
        target.go()
      }}
    >
      {cancel ? (
        children
      ) : (
        <>
          <IconArrowLeft size={15} />
          {target?.label ?? children}
        </>
      )}
    </Button>
  )
}
