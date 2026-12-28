// A jsdom-friendly stand-in for src/components/primitives/select.jsx, for the
// same reason as simpleDropdownMenu.jsx: Radix positions the select's list
// with floating-ui, which stalls for seconds per open in jsdom. It renders a
// native <select> carrying the trigger's id and aria attributes, so a test
// can use the field's label and userEvent.selectOptions:
//
//   vi.mock('../src/components/primitives/select.jsx', () => import('./support/simpleSelect.jsx'));
//
// Real select behaviour (keyboard, typeahead, positioning) is covered by the
// Playwright suite (TC-OVL-*, TC-A11Y-01 "select open").
import React, { createContext, useContext, useRef } from 'react';

const SelectContext = createContext(null);

export function Select({ value, defaultValue, onValueChange, disabled, required, name, children }) {
  // The trigger renders before the content in the tree, so its props are kept here for the content.
  const triggerProps = useRef({});
  return (
    <SelectContext.Provider value={{ value: value ?? defaultValue ?? '', onValueChange, disabled, required, name, triggerProps }}>
      {children}
    </SelectContext.Provider>
  );
}

export function SelectTrigger({ children, className, ...props }) {
  const context = useContext(SelectContext);
  context.triggerProps.current = props;
  return null;
}

export function SelectValue() {
  return null;
}

export function SelectContent({ children }) {
  const { value, onValueChange, disabled, required, name, triggerProps } = useContext(SelectContext);
  return (
    <select
      {...triggerProps.current}
      name={name}
      value={value}
      disabled={disabled}
      required={required}
      onChange={(event) => onValueChange?.(event.target.value)}
    >
      {value === '' && <option value="">Choose…</option>}
      {children}
    </select>
  );
}

export function SelectItem({ value, disabled, children }) {
  return <option value={value} disabled={disabled}>{textOf(children)}</option>;
}

/** A group with a SelectLabel becomes an <optgroup> labelled with its text. */
export function SelectGroup({ children }) {
  let label = '';
  const items = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement(child) && child.type === SelectLabel) label = textOf(child.props.children);
    else items.push(child);
  });
  return <optgroup label={label}>{items}</optgroup>;
}

export function SelectLabel() {
  return null;
}

export function SelectSeparator() {
  return null;
}

export function SelectScrollUpButton() {
  return null;
}

export function SelectScrollDownButton() {
  return null;
}

/** <option> takes text only: the plain text of the item's children. */
function textOf(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (React.isValidElement(node)) return textOf(node.props.children);
  return '';
}
