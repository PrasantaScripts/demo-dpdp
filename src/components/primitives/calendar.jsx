import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"

import { cn } from "@/lib/utils"

// Calendar on react-day-picker 8 (the version installed with date-fns 3).
// Square cells, 13px text, the 2px focus ring, and range selection drawn as a
// bg-primary/15 band with solid primary ends (DESIGN.md §2.5, §3, §4).
//
// react-day-picker joins these class names itself (no tailwind-merge), so no
// two lists below may set the same property at the same specificity. The
// selected background lives on `day_range_start` / `day_range_end` /
// single selection only; the range middle gets its band from the cell.
//
//   <Calendar mode="range" selected={{ from, to }} onSelect={setRange} />

const dayButtonClasses =
  "inline-flex h-8 w-8 items-center justify-center p-0 text-sm font-normal text-foreground hover:bg-[var(--state-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none"

function Calendar({ className, classNames, showOutsideDays = true, ...props }) {
  const isRange = props.mode === "range"

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        vhidden: "sr-only",
        months: "flex flex-col gap-4 sm:flex-row",
        month: "space-y-3",
        caption: "relative flex h-8 items-center justify-center",
        caption_label: "text-sm font-medium text-foreground",
        nav: "flex items-center gap-1",
        nav_button:
          "inline-flex h-7 w-7 items-center justify-center border border-input bg-transparent text-foreground state-layer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-[0.38]",
        nav_button_previous: "absolute left-0",
        nav_button_next: "absolute right-0",
        table: "w-full border-collapse",
        head_row: "flex",
        head_cell: "w-8 text-xs font-normal text-muted-foreground",
        row: "mt-1 flex w-full",
        cell: cn(
          "relative h-8 w-8 p-0 text-center text-sm focus-within:relative focus-within:z-20",
          isRange && "[&:has([aria-selected])]:bg-primary/15"
        ),
        day: dayButtonClasses,
        day_range_start: "day-range-start aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:hover:bg-primary",
        day_range_end: "day-range-end aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:hover:bg-primary",
        day_selected: isRange
          ? ""
          : "aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:hover:bg-primary",
        day_today: "font-semibold underline decoration-primary decoration-2 underline-offset-4",
        day_outside: "day-outside text-muted-foreground",
        day_disabled: "text-muted-foreground opacity-[0.38]",
        day_range_middle: "aria-selected:text-foreground",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        IconLeft: ({ className: iconClassName, ...iconProps }) => (
          <ChevronLeft className={cn("h-4 w-4", iconClassName)} aria-hidden="true" {...iconProps} />
        ),
        IconRight: ({ className: iconClassName, ...iconProps }) => (
          <ChevronRight className={cn("h-4 w-4", iconClassName)} aria-hidden="true" {...iconProps} />
        ),
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
