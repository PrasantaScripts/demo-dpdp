import React from 'react';
import { Input } from '../../../../components/primitives/input.jsx';
import { Label } from '../../../../components/primitives/label.jsx';
import { StepIntro, StepSection } from './StepSection.jsx';
import { WidgetTypeCards } from '../WidgetTypeCards.jsx';

/** Step 1: the screen's name, its application and its widget type(s). */
export function BasicsStep({ designer }) {
  const { screen, groupMembers, appName, editScreen, chooseWidgetTypes } = designer;
  const nameMissing = !String(screen.name || '').trim();
  return (
    <div className="flex flex-col gap-8">
      <StepIntro title="Basics">
        Name the screen and choose how it appears in your app. Next you add the purposes it asks consent for.
      </StepIntro>

      <div className="grid max-w-[640px] gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5" data-field="screen-name">
          <Label htmlFor="consent-screen-name">Screen name</Label>
          <Input id="consent-screen-name" value={screen.name} aria-invalid={nameMissing || undefined}
            aria-describedby="consent-screen-name-help"
            onChange={(event) => editScreen({ name: event.target.value })} />
          <p id="consent-screen-name-help" className={nameMissing ? 'text-xs text-critical' : 'text-xs text-muted-foreground'}>
            {nameMissing ? 'A name is required (check C1).' : 'The heading people see on the widget.'}
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-foreground">Application</span>
          <span className="flex h-9 items-center border border-border bg-muted px-3 text-base text-foreground" data-field="application">{appName}</span>
          <p className="text-xs text-muted-foreground">Change it with the application switcher in the sidebar.</p>
        </div>
      </div>

      <StepSection title="Widget type" term="widget"
        description={screen.widgets
          ? 'Choose one or more. Each type is saved as its own screen with its own ID; they share everything else.'
          : groupMembers.length > 1
            ? 'Saved together, one screen per type. The types are fixed once saved.'
            : 'How this screen appears in your app.'}>
        <WidgetTypeCards screen={screen} groupMembers={groupMembers}
          onChooseTypes={chooseWidgetTypes}
          onChooseType={(widget) => editScreen({ widget })} />
      </StepSection>
    </div>
  );
}
