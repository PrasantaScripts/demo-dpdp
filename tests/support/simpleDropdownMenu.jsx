// A jsdom-friendly stand-in for src/components/primitives/dropdown-menu.jsx.
//
// Why: Radix menus position themselves with floating-ui, and in jsdom each open
// stalls for 6–15 seconds (measured 2026-11-27; dialogs, which do not use
// floating-ui, open in under 100 ms). Component tests that only need "open the
// menu, pick an item" use this instead:
//
//   vi.mock('../src/components/primitives/dropdown-menu.jsx', () => import('./support/simpleDropdownMenu.jsx'));
//
// Real menu behaviour (keyboard, focus return, Esc, positioning) is covered by
// the Playwright suite in a real browser (TC-OVL-*).
import React, { createContext, useContext, useState } from 'react';

const MenuContext = createContext(null);

export function DropdownMenu({ children, open: controlledOpen, onOpenChange }) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  function setOpen(next) {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  }
  return <MenuContext.Provider value={{ open, setOpen }}>{children}</MenuContext.Provider>;
}

export function DropdownMenuTrigger({ children, asChild, ...props }) {
  const { open, setOpen } = useContext(MenuContext);
  const triggerProps = { ...props, 'aria-haspopup': 'menu', 'aria-expanded': open, onClick: () => setOpen(!open) };
  if (asChild && React.isValidElement(children)) return React.cloneElement(children, triggerProps);
  return <button type="button" {...triggerProps}>{children}</button>;
}

export function DropdownMenuContent({ children, className }) {
  const { open } = useContext(MenuContext);
  if (!open) return null;
  return <div role="menu" className={className}>{children}</div>;
}

export function DropdownMenuItem({ children, onSelect, destructive, disabled, className }) {
  const { setOpen } = useContext(MenuContext);
  function choose() {
    if (disabled) return;
    onSelect?.(new Event('select'));
    setOpen(false);
  }
  return (
    <div role="menuitem" tabIndex={-1} aria-disabled={disabled || undefined} data-destructive={destructive || undefined} className={className} onClick={choose}>
      {children}
    </div>
  );
}

export function DropdownMenuLabel({ children, className }) { return <div className={className}>{children}</div>; }
export function DropdownMenuSeparator() { return <hr />; }
export function DropdownMenuShortcut({ children }) { return <span>{children}</span>; }
export function DropdownMenuGroup({ children }) { return <div role="group">{children}</div>; }
export function DropdownMenuSub({ children }) { return <div>{children}</div>; }
export function DropdownMenuSubTrigger({ children }) { return <div role="menuitem">{children}</div>; }
export function DropdownMenuSubContent({ children }) { return <div role="menu">{children}</div>; }
export function DropdownMenuPortal({ children }) { return children; }
export function DropdownMenuRadioGroup({ children }) { return <div role="group">{children}</div>; }
export function DropdownMenuRadioItem({ children, onSelect }) { return <div role="menuitemradio" onClick={onSelect}>{children}</div>; }
export function DropdownMenuCheckboxItem({ children, onSelect }) { return <div role="menuitemcheckbox" onClick={onSelect}>{children}</div>; }
