import * as React from "react"
import * as LabelPrimitive from "@radix-ui/react-label"
import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"

// No leading-none: Devanagari and Bengali labels need their full line height
// so matras never clip (DESIGN.md §4).
const labelVariants = cva(
  "text-sm font-medium text-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-[0.38]"
)

const Label = React.forwardRef(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants(), className)}
    {...props}
  />
))
Label.displayName = LabelPrimitive.Root.displayName

export { Label }
