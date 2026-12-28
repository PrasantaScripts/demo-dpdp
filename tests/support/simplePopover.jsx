// A jsdom-friendly stand-in for src/components/primitives/popover.jsx, for the
// same reason as simpleDropdownMenu.jsx: Radix positions popovers with
// floating-ui, which stalls for seconds per open in jsdom. Use:
//
//   vi.mock('../../src/components/primitives/popover.jsx', () => import('../support/simplePopover.jsx'));
//
// Supports controlled (open / onOpenChange) and uncontrolled use. Esc and
// outside clicks are not modelled; real popover behaviour is covered in
// Playwright (TC-OVL-*).
import React, { createContext, useContext, useState } from 'react';

const PopoverContext = createContext(null);

export function Popover({ children, open: controlledOpen, onOpenChange }) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  function setOpen(next) {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  }
  return <PopoverContext.Provider value={{ open, setOpen }}>{children}</PopoverContext.Provider>;
}

export function PopoverTrigger({ children, asChild, ...props }) {
  const { open, setOpen } = useContext(PopoverContext);
  const triggerProps = { ...props, 'aria-haspopup': 'dialog', 'aria-expanded': open, onClick: () => setOpen(!open) };
  if (asChild && React.isValidElement(children)) return React.cloneElement(children, triggerProps);
  return <button type="button" {...triggerProps}>{children}</button>;
}

export function PopoverAnchor({ children }) {
  return children;
}

export function PopoverContent({ children, className, align, sideOffset, ...props }) {
  const { open } = useContext(PopoverContext);
  if (!open) return null;
  return <div role="dialog" data-overlay="popover" className={className} {...props}>{children}</div>;
}
