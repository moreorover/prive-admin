import type { ReactNode, RefObject } from "react"

import { IconX } from "@tabler/icons-react"
import { Drawer, DrawerBackdrop, DrawerContent, DrawerTitle, DrawerClose } from "@ui-sdk/react/drawer"

export default function NavigationDrawer({
  open,
  onOpenChange,
  trigger,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger: RefObject<HTMLButtonElement | null>
  children: ReactNode
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} side="left" preventEdgeSwipe>
      <DrawerBackdrop className="navShade" />
      <DrawerContent className="rail" finalFocus={() => trigger.current}>
        <div className="railTop">
          <DrawerTitle>Navigation</DrawerTitle>
          <DrawerClose aria-label="Close navigation">
            <IconX size={18} />
          </DrawerClose>
        </div>
        {children}
      </DrawerContent>
    </Drawer>
  )
}
