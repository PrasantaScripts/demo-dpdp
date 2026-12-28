import React from 'react';
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue
} from '@/components/primitives/select.jsx';

// The New notice dialog's Application and Purpose choices on the shadcn
// Select (review R-28: it replaces the hand-made components/ui/SelectMenu).
// Options that share a `group` are listed under it, in the order the groups
// first appear; a disabled option keeps its short note ("NTC-002").
//
//   <OptionSelect value onChange options placeholder required disabled ariaLabel testId />
//
// options: [{ value, label, hint?, disabled?, group? }]

function groupOptions(options) {
  const sections = [];
  for (const option of options) {
    const group = option.group || null;
    let section = sections.find((candidate) => candidate.group === group);
    if (!section) {
      section = { group, options: [] };
      sections.push(section);
    }
    section.options.push(option);
  }
  return sections;
}

function OptionItem({ option }) {
  return (
    <SelectItem value={option.value} disabled={option.disabled}>
      {option.label}
      {option.hint && <span className="ml-2 text-xs text-muted-foreground">{option.hint}</span>}
    </SelectItem>
  );
}

export function OptionSelect({ value, onChange, options, placeholder = 'Select…', required = false, disabled = false, ariaLabel, testId }) {
  const sections = groupOptions(options);
  return (
    // Radix Select shows the placeholder only for an empty value.
    <Select value={value || ''} onValueChange={onChange} required={required} disabled={disabled}>
      <SelectTrigger aria-label={ariaLabel} data-testid={testId} className="bg-card text-sm">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {sections.map((section) => {
          if (!section.group) {
            return section.options.map((option) => <OptionItem key={option.value} option={option} />);
          }
          return (
            <SelectGroup key={section.group}>
              <SelectLabel>{section.group}</SelectLabel>
              {section.options.map((option) => <OptionItem key={option.value} option={option} />)}
            </SelectGroup>
          );
        })}
      </SelectContent>
    </Select>
  );
}
