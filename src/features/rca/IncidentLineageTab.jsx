import React, { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { TagList } from '@/components/display/TagList.jsx';
import { LineageGraph } from '@/components/flows/LineageGraph.jsx';
import { kindLabelFor } from '@/components/flows/lineageModel.js';
import { Button } from '@/components/primitives/button.jsx';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/primitives/dialog.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { cn } from '@/lib/utils.js';

// The Lineage tab of an incident (SCREEN_SPECS §3, ARCHITECTURE §12): the
// read-only graph of the chosen path, a readable list of its steps, the
// incident's other L-… lineages, and sinks that have no lineage.

function SectionTitle({ children }) {
  return <h3 className="mb-3 text-balance text-base font-semibold text-foreground">{children}</h3>;
}

/**
 * The trace as a readable list beside the graph: long node names wrap here,
 * where the graph has to truncate them, and the broken step says why.
 */
function LineageSteps({ trace }) {
  return (
    <ol aria-label="Steps on this path" className="mt-4 border-t border-border">
      {trace.map((step, index) => (
        <li key={`${index}-${step.name}`} className="grid grid-cols-[24px_minmax(0,1fr)] gap-2 border-b border-border py-2">
          <span className="text-xs tabular-nums text-muted-foreground">{index + 1}</span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="break-all font-mono text-xs text-foreground">{step.name}</span>
              <span className="text-xs text-muted-foreground">{kindLabelFor(step.kind)}</span>
            </span>
            {step.broken && (
              <span className="mt-1 block text-sm text-critical">
                <span className="sr-only">Broken here: </span>
                <span>{decodeDisplayText(step.caption || 'Broken')}</span>
              </span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The paths this incident has, as choices for the graph: the main trace first. */
function lineageChoices(incident) {
  const choices = [];
  if ((incident.trace || []).length > 0) choices.push({ id: 'trace', label: 'Main trace', trace: incident.trace });
  for (const lineage of incident.lineages || []) {
    if ((lineage.trace || []).length > 0) choices.push({ id: lineage.id, label: lineage.id, trace: lineage.trace, mono: true });
  }
  return choices;
}

function LineageChooser({ choices, chosenId, onChoose }) {
  return (
    <div role="group" aria-label="Lineage" className="mb-3 flex flex-wrap gap-1">
      {choices.map((choice) => (
        <button
          key={choice.id}
          type="button"
          aria-pressed={chosenId === choice.id}
          onClick={() => onChoose(choice.id)}
          className={cn(
            'state-layer h-7 border border-input px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            choice.mono && 'font-mono',
            chosenId === choice.id && 'border-primary text-foreground'
          )}
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}

/** "Open larger": the same path in a dialog, left to right, up to 90vw wide and 80vh tall. */
function OpenLargerDialog({ choice }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Maximize2 aria-hidden="true" />Open larger</Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="w-auto max-w-[90vw]">
        <DialogTitle>{choice.mono ? `Lineage ${choice.label}` : 'Lineage trace'}</DialogTitle>
        <LineageGraph
          trace={choice.trace}
          direction="horizontal"
          sizeToContent
          maxWidth="calc(90vw - 50px)"
          maxHeight="calc(80vh - 96px)"
          className="min-w-[min(560px,calc(90vw-50px))]"
        />
      </DialogContent>
    </Dialog>
  );
}

export function LineageTab({ row }) {
  const { incident } = row;
  const choices = lineageChoices(incident);
  const [chosenId, setChosenId] = useState(null);
  const chosen = choices.find((choice) => choice.id === chosenId) || choices[0] || null;

  const sinksWithoutLineage = [];
  for (const lineage of incident.lineages || []) {
    if ((lineage.trace || []).length === 0) sinksWithoutLineage.push(...(lineage.sinks || []));
  }

  return (
    <>
      {/* Above the graph: a tall graph would push the button off the screen. */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-balance text-base font-semibold text-foreground">Lineage trace — where it broke</h3>
        {chosen && <OpenLargerDialog choice={chosen} />}
      </div>
      {choices.length > 1 && <LineageChooser choices={choices} chosenId={chosen?.id} onChoose={setChosenId} />}
      {/* Keyed by the path so React Flow fits the new graph to view. In this
          narrow panel a long chain runs top to bottom at full size. */}
      <LineageGraph key={`${row.id}:${chosen?.id || 'none'}`} trace={chosen ? chosen.trace : []} />
      {chosen && <LineageSteps trace={chosen.trace} />}
      {sinksWithoutLineage.length > 0 && (
        <section className="mt-6">
          <SectionTitle>Sinks with no lineage</SectionTitle>
          <TagList items={sinksWithoutLineage} mono max={12} format={(sink) => sink} />
        </section>
      )}
    </>
  );
}
