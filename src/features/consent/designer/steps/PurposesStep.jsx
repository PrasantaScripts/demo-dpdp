import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/primitives/button.jsx';
import { decodeDisplayText } from '../../../../lib/decodeDisplayText.js';
import { StepIntro, StepSection } from './StepSection.jsx';
import { PurposeCard } from './PurposeCard.jsx';
import { PurposePicker } from '../PurposePicker.jsx';

function addPlaceholder({ purposes, candidates, withNotice }) {
  if (purposes.length === 0) return 'This application has no purposes yet';
  if (candidates.length === 0) return 'Every purpose is already on this screen';
  if (withNotice.length === 0) return 'No purpose can be added yet — publish a notice for it first';
  return 'Choose purposes to add…';
}

// "Payroll is a legitimate use", "Payroll and Security are legitimate uses".
function legitimateUsesSentence(uses) {
  const names = uses.map((use) => decodeDisplayText(use.title));
  if (names.length === 1) return `${names[0]} is a legitimate use`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} are legitimate uses`;
}

/** Step 2: the purposes the screen asks consent for, and their data items. */
export function PurposesStep({ designer }) {
  const {
    screen, purposes, candidates, withNotice, withoutNotice, legitimateUses = [], addKeys, setAddChoices,
    addPurposes, removePurpose, toggleItem, addItem
  } = designer;
  // Each card's purpose record, found by key once instead of a scan per card.
  const recordByKey = useMemo(() => {
    const byKey = new Map();
    for (const record of purposes) if (!byKey.has(record.key)) byKey.set(record.key, record);
    return byKey;
  }, [purposes]);

  return (
    <div className="flex flex-col gap-8">
      <StepIntro title="Purposes & data">
        Each purpose gets its own toggle, so people can agree to some and not others (S.6(1)). Nothing is ticked for them.
      </StepIntro>

      <StepSection title="Purposes on this screen" term="purpose" data-section="purposes"
        description="Data items come from each purpose's record: the data it is recorded as using. Untick what this screen does not ask for. An item outside the record must come off before the screen can be published.">
        {screen.purposes.length === 0 && (
          <p className="border border-dashed border-input px-4 py-6 text-sm text-muted-foreground">
            No purposes yet. Add one below: its data items come from its purpose record.
          </p>
        )}
        <div className="flex flex-col gap-3">
          {screen.purposes.map((purpose) => (
            // The designer's handlers keep one identity, so a card whose
            // purpose did not change is not drawn again (PurposeCard is memoised).
            <PurposeCard key={purpose.key} purpose={purpose}
              record={recordByKey.get(purpose.key)}
              onRemove={removePurpose}
              onToggleItem={toggleItem}
              onAddItem={addItem} />
          ))}
        </div>
      </StepSection>

      <StepSection title="Add purposes"
        description="Purposes come from this application's purpose records. A purpose can be added once its notice is published (S.5(1)); the greyed-out ones need one first.">
        <div className="flex max-w-[640px] items-center gap-2">
          {/* A purpose can be added once its notice is published; the others
              are listed greyed out, saying so. */}
          <PurposePicker className="flex-1" value={addKeys} ariaLabel="Purposes to add" testId="add-purpose-select"
            onChange={setAddChoices}
            placeholder={addPlaceholder({ purposes, candidates, withNotice })}
            options={[
              ...withNotice.map((c) => ({ value: c.key, label: decodeDisplayText(c.title), group: 'Has a published notice' })),
              ...withoutNotice.map((c) => ({
                value: c.key, label: decodeDisplayText(c.title), hint: 'needs a notice', disabled: true,
                group: 'No published notice yet — publish its notice in Notice design first'
              }))
            ]} />
          <Button type="button" variant="outline" disabled={addKeys.length === 0} onClick={() => addPurposes(addKeys)}>
            {addKeys.length > 1 ? `+ Add purposes (${addKeys.length})` : '+ Add purpose'}
          </Button>
        </div>
        {withoutNotice.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {`${withoutNotice.length} purpose${withoutNotice.length === 1 ? ' needs' : 's need'} a published notice first. `}
            <Link to="/notices" className="text-primary underline decoration-1 underline-offset-4 hover:decoration-2">Open Notice design</Link>
          </p>
        )}
        {/* Legitimate uses (S.7) need no consent, so they are never a switch (lint C18). */}
        {legitimateUses.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {`${legitimateUsesSentence(legitimateUses)} under Section 7, so ${legitimateUses.length === 1 ? 'it is' : 'they are'} not asked for on a consent screen. The screens list ${legitimateUses.length === 1 ? 'it' : 'them'} under “Uses without consent” once that list is published in `}
            <Link to="/notices/policies" className="text-primary underline decoration-1 underline-offset-4 hover:decoration-2">Policies &amp; legal</Link>
            .
          </p>
        )}
      </StepSection>
    </div>
  );
}
