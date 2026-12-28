import * as React from "react"

/**
 * Focus goes back to whatever opened a dialog, sheet or palette when it
 * closes (DESIGN.md §7, TC-OVL-01).
 *
 * Radix returns focus to its own <Trigger>, but most of our dialogs are
 * controlled (`open` state set by a button, a menu item or a shortcut) and have
 * no Trigger, so Radix had nowhere to put focus and it fell to <body>. This
 * remembers the focused element at the moment the overlay opens and focuses it
 * again on close.
 *
 *   const returnFocus = useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus })
 *   <DialogPrimitive.Content {...props} {...returnFocus} />
 *
 * A caller's own handlers still run first; one that calls
 * event.preventDefault() keeps full control of focus. A dialog opened from a
 * menu item opens after the menu has given focus back to its own trigger, so
 * that trigger is what gets focus again. If the remembered element has left the
 * page, Radix's default applies.
 */
export function useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus } = {}) {
  const openerRef = React.useRef(null)

  // Radix moves focus into the overlay right after this event, so the active
  // element here is still the one that opened it.
  const handleOpenAutoFocus = React.useCallback((event) => {
    let active = document.activeElement
    // Opened from a menu item before the menu had handed focus back (a race on
    // a busy page): remember the menu's trigger, not the item that is about
    // to leave the page.
    const menu = active && active.closest ? active.closest('[role="menu"]') : null
    if (menu && menu.id) {
      const menuTrigger = document.querySelector(`[aria-controls="${menu.id}"]`)
      if (menuTrigger) active = menuTrigger
    }
    openerRef.current = active && active !== document.body ? active : null
    onOpenAutoFocus?.(event)
  }, [onOpenAutoFocus])

  const handleCloseAutoFocus = React.useCallback((event) => {
    onCloseAutoFocus?.(event)
    if (event.defaultPrevented) return
    const opener = openerRef.current
    openerRef.current = null
    if (opener && opener.isConnected && typeof opener.focus === "function") {
      event.preventDefault()
      opener.focus({ preventScroll: true })
    }
  }, [onCloseAutoFocus])

  return { onOpenAutoFocus: handleOpenAutoFocus, onCloseAutoFocus: handleCloseAutoFocus }
}
