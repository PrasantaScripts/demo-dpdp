import * as React from "react"
import { Toaster as Sonner, toast } from "sonner"

import { useTheme } from "@/components/theme/ThemeProvider.jsx"

// Sonner's own stylesheet targets [data-sonner-toast][data-styled=true], which
// outranks a single Tailwind class. The group-[.toaster]: / group-[.toast]:
// prefixes raise our classes above it, the --border-radius variable squares
// the toast, and the buttons need ! because Sonner rounds [data-button] even
// more specifically.
const Toaster = ({ style, ...props }) => {
  const { resolvedTheme } = useTheme()

  // Esc dismisses the toasts, like every other overlay (DESIGN.md §7). A toast
  // never takes focus, so focus simply stays where it was. Radix menus, dialogs
  // and sheets handle Esc first and mark it handled (defaultPrevented): then
  // that press closes only them and the toasts stay.
  React.useEffect(() => {
    function dismissOnEscape(event) {
      if (event.key !== "Escape" || event.defaultPrevented) return
      toast.dismiss()
    }
    document.addEventListener("keydown", dismissOnEscape)
    return () => document.removeEventListener("keydown", dismissOnEscape)
  }, [])

  return (
    <Sonner
      theme={resolvedTheme}
      position="bottom-center"
      duration={4000}
      visibleToasts={3}
      className="toaster group"
      style={{ "--border-radius": "0px", ...style }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-none group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]:bg-popover group-[.toaster]:text-sm group-[.toaster]:text-popover-foreground group-[.toaster]:shadow-float",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground !rounded-none",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground !rounded-none",
        },
      }}
      {...props}
    />
  )
}

export { Toaster, toast }
