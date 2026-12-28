import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WIDGET_LABELS } from './screenModel.js';

// The four widget types as square cards with a small picture and what each
// is best for (docs/SCREEN_SPECS.md §5, step 1).
const BEST_FOR = {
  'Consent modal': 'Best for sign-up and checkout: it asks before any data is collected.',
  'Embedded form': 'Best for a form inside a page, such as a newsletter box.',
  'Preference center': 'Best for an account page where people review and withdraw consent.',
  'Consent banner': 'Best for every page: a bar at the bottom with Accept all, Reject all and Manage preferences.'
};

// A tiny drawing of each widget on a page, in token colours, as the SDK
// draws it: purpose rows with a switch each, and the answers at the foot —
// two equal halves of one bar on a first visit, one Save in the preference
// centre.
function PurposeRows({ count, onRow = -1 }) {
  return Array.from({ length: count }, (_, row) => (
    <div key={row} className="mt-1 flex items-center gap-1 border-t border-border pt-1">
      <div className="h-1 flex-1 bg-border" />
      <div className={cn('h-1.5 w-3', row === onRow ? 'bg-primary/70' : 'border border-input')} />
    </div>
  ));
}

function AnswerBar({ single = false }) {
  if (single) return <div className="mt-1.5 h-1.5 w-full bg-primary/70" />;
  return (
    <div className="mt-1.5 flex h-1.5 w-full">
      <div className="flex-1 bg-primary/70" />
      <div className="w-px bg-card" />
      <div className="flex-1 bg-primary/70" />
    </div>
  );
}

function Thumbnail({ type }) {
  const line = 'h-1 bg-border';
  if (type === 'Consent modal') {
    return (
      <div aria-hidden="true" className="relative h-16 bg-muted p-1.5">
        <div className={cn(line, 'w-2/3')} />
        <div className={cn(line, 'mt-1 w-1/2')} />
        <div className="absolute inset-x-6 top-1.5 bg-card p-1 shadow-float">
          <div className="h-1 w-1/2 bg-muted-foreground/50" />
          <PurposeRows count={2} onRow={0} />
          <AnswerBar />
        </div>
      </div>
    );
  }
  if (type === 'Embedded form') {
    return (
      <div aria-hidden="true" className="flex h-16 gap-1.5 bg-muted p-1.5">
        <div className="flex-1">
          <div className={cn(line, 'w-full')} />
          <div className={cn(line, 'mt-1 w-4/5')} />
          <div className={cn(line, 'mt-1 w-3/5')} />
        </div>
        <div className="w-1/2 border border-input bg-card p-1">
          <div className="h-1 w-3/4 bg-muted-foreground/50" />
          <PurposeRows count={1} />
          <AnswerBar />
        </div>
      </div>
    );
  }
  if (type === 'Consent banner') {
    return (
      <div aria-hidden="true" className="relative h-16 bg-muted p-1.5">
        <div className={cn(line, 'w-2/3')} />
        <div className={cn(line, 'mt-1 w-1/2')} />
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-card px-1.5 py-1 shadow-float">
          <div className="flex-1">
            <div className="h-1 w-1/2 bg-muted-foreground/50" />
            <div className="mt-1 h-1 w-4/5 bg-border" />
          </div>
          <div className="w-2/5"><AnswerBar /><div className="mt-0.5 h-1.5 w-full border border-input" /></div>
        </div>
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="h-16 bg-muted px-4 py-1.5">
      <div className="h-full bg-card p-1 shadow-float">
        <div className="h-1 w-1/2 bg-muted-foreground/50" />
        <PurposeRows count={2} onRow={1} />
        <AnswerBar single />
      </div>
    </div>
  );
}

function Card({ type, selected, role, onClick, disabled, idLabel }) {
  const ariaProps = role === 'radio' ? { role: 'radio', 'aria-checked': selected } : { 'aria-pressed': selected };
  return (
    <button type="button" data-value={type} disabled={disabled} onClick={onClick} {...ariaProps}
      className={cn(
        'flex min-w-0 flex-col gap-2 border bg-card p-3 text-left state-layer disabled:cursor-not-allowed',
        selected ? 'border-primary' : 'border-input',
        disabled && !selected && 'opacity-[0.38]'
      )}>
      <Thumbnail type={type} />
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className={cn('grid size-4 shrink-0 place-items-center border', selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}>
          {selected && <Check className="size-3" strokeWidth={3} />}
        </span>
        <span className="text-sm font-medium text-foreground">{type}</span>
      </span>
      {idLabel && <span className="font-mono text-xs text-muted-foreground">{idLabel}</span>}
      <span className="text-xs text-muted-foreground">{BEST_FOR[type]}</span>
    </button>
  );
}

// Two by two: four cards in a row would be too narrow for their text.
const GRID = 'grid grid-cols-1 gap-3 border-0 p-0 m-0 min-w-0 sm:grid-cols-2';

/**
 * - A new screen: tick one or more types (one screen per type, joined as a
 *   group); the last tick stays.
 * - A saved screen on its own: pick its one type.
 * - A saved group: its types, fixed.
 */
export function WidgetTypeCards({ screen, groupMembers, onChooseTypes, onChooseType }) {
  if (screen.widgets) {
    return (
      <fieldset aria-label="Widget types" data-testid="widget-types-select" data-value={screen.widgets.join(',')} className={GRID}>
        {WIDGET_LABELS.map((type) => {
          const selected = screen.widgets.includes(type);
          return (
            <Card key={type} type={type} selected={selected}
              onClick={() => onChooseTypes(selected ? screen.widgets.filter((label) => label !== type) : [...screen.widgets, type])} />
          );
        })}
      </fieldset>
    );
  }
  if (groupMembers.length > 1) {
    return (
      <fieldset disabled aria-disabled="true" aria-label="Widget type" data-testid="widget-types-select" data-value={groupMembers.map((member) => member.widget).join(',')} className={GRID}>
        {WIDGET_LABELS.map((type) => {
          const member = groupMembers.find((candidate) => candidate.widget === type);
          return <Card key={type} type={type} selected={Boolean(member)} disabled idLabel={member?.server_id ? member.id : ''} />;
        })}
      </fieldset>
    );
  }
  return (
    <div role="radiogroup" aria-label="Widget type" data-testid="widget-select" data-value={screen.widget} className={GRID}>
      {WIDGET_LABELS.map((type) => (
        <Card key={type} type={type} role="radio" selected={screen.widget === type}
          onClick={() => { if (screen.widget !== type) onChooseType(type); }} />
      ))}
    </div>
  );
}
