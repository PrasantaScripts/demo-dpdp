import * as React from "react"
import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Square badges (DESIGN.md §3). Semantic tones use the soft background with
// the coloured foreground (§2.3); critical-solid is for severity "critical".
const badgeVariants = cva(
  "inline-flex h-5 items-center gap-1 whitespace-nowrap border px-1.5 text-xs font-medium",
  {
    variants: {
      variant: {
        neutral: "border-transparent bg-muted text-muted-foreground",
        outline: "border-border text-foreground",
        critical: "border-transparent bg-critical-soft text-critical",
        "critical-solid": "border-transparent bg-critical text-critical-on-solid",
        warning: "border-transparent bg-warning-soft text-warning",
        success: "border-transparent bg-success-soft text-success",
        info: "border-transparent bg-info-soft text-info",
        primary: "border-transparent bg-primary/10 text-primary",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
