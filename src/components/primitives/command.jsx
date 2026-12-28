import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Command as CommandPrimitive, useCommandState } from "cmdk"
import { Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Dialog, DialogOverlay, DialogPortal } from "@/components/primitives/dialog"
import { useReturnFocus } from "@/components/primitives/returnFocus"

const Command = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive
    ref={ref}
    className={cn(
      "flex h-full w-full flex-col overflow-hidden bg-popover text-popover-foreground",
      className
    )}
    {...props}
  />
))
Command.displayName = CommandPrimitive.displayName

// The palette sits near the top of the viewport (not centred) so its position
// does not jump as results grow, so it renders its own Content rather than
// reusing DialogContent. The title and description are for screen readers.
const CommandDialog = ({
  children,
  title = "Command palette",
  description = "Search for a page, record or action",
  ...props
}) => {
  const returnFocus = useReturnFocus()
  return (
    <Dialog {...props}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          data-overlay="command"
          {...returnFocus}
          className="fixed left-1/2 top-[15vh] z-50 w-full max-w-[640px] -translate-x-1/2 overflow-hidden border border-border bg-popover p-0 text-popover-foreground shadow-float"
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">{description}</DialogPrimitive.Description>
          <Command className="[&_[cmdk-list]]:max-h-[min(400px,60vh)]">{children}</Command>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}

const CommandInput = React.forwardRef(({ className, ...props }, ref) => (
  <div className="flex items-center gap-2 border-b border-border px-3" cmdk-input-wrapper="">
    <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    <CommandPrimitive.Input
      ref={ref}
      className={cn(
        "flex h-10 w-full bg-transparent py-2 text-base text-foreground outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:opacity-[0.38]",
        className
      )}
      {...props}
    />
  </div>
))
CommandInput.displayName = CommandPrimitive.Input.displayName

const CommandList = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.List
    ref={ref}
    className={cn("max-h-[300px] overflow-y-auto overflow-x-hidden", className)}
    {...props}
  />
))
CommandList.displayName = CommandPrimitive.List.displayName

const CommandEmpty = React.forwardRef((props, ref) => (
  <CommandPrimitive.Empty
    ref={ref}
    className="py-6 text-center text-sm text-muted-foreground"
    {...props}
  />
))
CommandEmpty.displayName = CommandPrimitive.Empty.displayName

// Group heading: sentence case, muted, never uppercase or tracked (DESIGN.md §4).
const CommandGroup = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className={cn(
      "overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground",
      className
    )}
    {...props}
  />
))
CommandGroup.displayName = CommandPrimitive.Group.displayName

// A plain decorative line rather than cmdk's Separator: that one carries
// role="separator", which a listbox may not contain (axe aria-required-children),
// and a screen reader gains nothing from it between the labelled groups. Like
// cmdk's, it hides while a search is typed.
const CommandSeparator = React.forwardRef(({ className, alwaysRender = false, ...props }, ref) => {
  const searching = useCommandState((state) => Boolean(state.search))
  if (searching && !alwaysRender) return null
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-slot="command-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
})
CommandSeparator.displayName = "CommandSeparator"

// cmdk always writes data-selected / data-disabled as "true" or "false", so
// the variants must match the value, not just the attribute's presence.
const CommandItem = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex min-h-8 cursor-default select-none items-center gap-2 px-2 py-1 text-sm outline-none transition-colors data-[disabled=true]:pointer-events-none data-[selected=true]:bg-[var(--state-hover)] data-[disabled=true]:opacity-[0.38] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
      className
    )}
    {...props}
  />
))
CommandItem.displayName = CommandPrimitive.Item.displayName

const CommandShortcut = ({ className, ...props }) => {
  return (
    <span
      className={cn("ml-auto font-mono text-xs text-muted-foreground", className)}
      {...props}
    />
  )
}
CommandShortcut.displayName = "CommandShortcut"

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
}
