import * as React from "react"
import * as SheetPrimitive from "@radix-ui/react-dialog"
import { cva } from "class-variance-authority"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/primitives/button"
import { useReturnFocus } from "@/components/primitives/returnFocus"

const Sheet = SheetPrimitive.Root

const SheetTrigger = SheetPrimitive.Trigger

const SheetClose = SheetPrimitive.Close

const SheetPortal = SheetPrimitive.Portal

const SheetOverlay = React.forwardRef(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    data-overlay="scrim"
    className={cn("fixed inset-0 z-50 bg-[var(--scrim)]", className)}
    {...props}
    ref={ref}
  />
))
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName

// Layout: sticky header, scrolling SheetBody, sticky footer (DESIGN.md §7).
const sheetVariants = cva(
  "fixed z-50 flex flex-col border-border bg-popover p-0 text-popover-foreground shadow-float",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 max-h-[calc(100dvh-48px)] border-b",
        bottom: "inset-x-0 bottom-0 max-h-[calc(100dvh-48px)] border-t",
        left: "inset-y-0 left-0 h-full w-full border-r sm:max-w-[560px]",
        right: "inset-y-0 right-0 h-full w-full border-l sm:max-w-[560px]",
      },
    },
    defaultVariants: {
      side: "right",
    },
  }
)

const SheetContent = React.forwardRef(({ side = "right", className, children, onOpenAutoFocus, onCloseAutoFocus, ...props }, ref) => {
  const returnFocus = useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus })
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        ref={ref}
        // base.css has slide keyframes for the right edge (detail, forms) and the
        // left edge (narrow-screen navigation); top and bottom open without one.
        data-overlay={side === "right" ? "sheet" : side === "left" ? "sheet-left" : undefined}
        className={cn(sheetVariants({ side }), className)}
        {...props}
        {...returnFocus}
      >
        {children}
        {/* Rendered after the children so it paints above the sticky header. */}
        <SheetPrimitive.Close
          aria-label="Close"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            "absolute right-4 top-3 z-10 text-muted-foreground"
          )}
        >
          <X aria-hidden="true" />
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPortal>
  )
})
SheetContent.displayName = SheetPrimitive.Content.displayName

// Right padding keeps a long title clear of the close button.
const SheetHeader = ({ className, ...props }) => (
  <div
    className={cn(
      "sticky top-0 flex shrink-0 flex-col gap-1 border-b border-border bg-popover px-6 py-4 pr-14 text-left",
      className
    )}
    {...props}
  />
)
SheetHeader.displayName = "SheetHeader"

const SheetBody = ({ className, ...props }) => (
  // overscroll-contain: scrolling past the end does not scroll the page behind (touch).
  <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-4", className)} {...props} />
)
SheetBody.displayName = "SheetBody"

const SheetFooter = ({ className, ...props }) => (
  <div
    className={cn(
      "sticky bottom-0 mt-auto flex shrink-0 justify-end gap-2 border-t border-border bg-popover px-6 py-3",
      className
    )}
    {...props}
  />
)
SheetFooter.displayName = "SheetFooter"

const SheetTitle = React.forwardRef(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold text-foreground", className)}
    {...props}
  />
))
SheetTitle.displayName = SheetPrimitive.Title.displayName

const SheetDescription = React.forwardRef(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
SheetDescription.displayName = SheetPrimitive.Description.displayName

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
