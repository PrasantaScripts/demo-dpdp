import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Checklist } from '../../../../components/display/ChecklistRow.jsx';
import { PublishSteps } from '../../PublishSteps.jsx';
import { FIX_IN_HEADER, FIX_OUTSIDE, stepOfCheck } from '../designerSteps.js';
import { membersOf } from '../screenModel.js';
import { StepIntro, StepSection } from './StepSection.jsx';
import { versionChanges } from './versionChanges.js';

function checkState(check) {
  if (check.pass) return 'pass';
  return check.level === 'warn' ? 'warn' : 'fail';
}

function VersionChanges({ screen }) {
  // Worked out again only when the screen changes, not on every redraw of
  // the step — switching the preview language redraws it (2026-12-09).
  const { baseline, lines } = useMemo(() => versionChanges(screen), [screen]);
  if (screen.version === 0) return <p className="text-sm text-muted-foreground">Not published yet: everything on this screen goes live with version 1.</p>;
  if (baseline === null) return <p className="text-sm text-muted-foreground">{`Live as version ${screen.version}. Its published copy is not available to compare.`}</p>;
  if (lines.length === 0) return <p className="text-sm text-muted-foreground">{`No changes since version ${baseline}.`}</p>;
  return (
    <ul className="m-0 flex flex-col gap-1 border border-border px-4 py-3" data-version-changes="">
      {lines.map((line) => <li key={line} className="ml-4 list-disc text-sm text-foreground">{line}</li>)}
    </ul>
  );
}

// After publishing: the IDs the app uses and how to show the screen (the SDK).
function LiveScreenHint({ screen, allScreens }) {
  const ids = [];
  for (const member of membersOf(screen, allScreens)) if (member.server_id) ids.push(member.id);
  const firstId = ids[0] || screen.id;
  return (
    <div className="border border-success/40 bg-success-soft px-4 py-3" data-live-hint="">
      <p className="text-sm font-medium text-foreground">{`Live as ${ids.join(', ')} · version ${screen.version}`}</p>
      <p className="mt-1 text-sm text-foreground">
        To show it in your app, create an API key in Settings → API keys, then call{' '}
        <code className="bg-card px-1 font-mono text-xs">{`showScreen({ displayId: '${firstId}' })`}</code>{' '}
        with the consent SDK.
      </p>
      <Link to="/settings/sdk-guide" className="mt-1 inline-block text-sm text-primary underline decoration-1 underline-offset-4 hover:decoration-2">Open the SDK guide</Link>
    </div>
  );
}

/** Step 5: the checks, what changes, where the screen is on its way to going live. */
export function ReviewStep({ designer, onStepChange }) {
  const navigate = useNavigate();
  const { screen, checks, lintBlockers, progress, allScreens } = designer;
  let passing = 0;
  for (const check of checks) if (check.pass) passing += 1;

  const items = checks.map((check) => {
    const fixStep = stepOfCheck(check.id);
    const outside = FIX_OUTSIDE[check.id];
    const headerField = FIX_IN_HEADER[check.id];
    let onFix;
    if (!check.pass && fixStep) onFix = () => onStepChange(fixStep);
    else if (!check.pass && headerField) onFix = () => document.getElementById(headerField)?.focus();
    else if (!check.pass && outside) onFix = () => navigate(outside.href);
    return {
      id: check.id,
      state: checkState(check),
      label: check.label,
      detail: check.pass ? undefined : check.why,
      reference: check.ref,
      onFix,
      fixLabel: outside && !check.pass ? outside.label : 'How to fix'
    };
  });

  return (
    <div className="flex flex-col gap-8">
      <StepIntro title="Review & publish">
        The same DPDP checks run on the server before approval and publishing. Fix what is marked, then use the button below.
      </StepIntro>

      {screen.version > 0 && !screen.dirty && !screen.has_unpublished_changes && <LiveScreenHint screen={screen} allScreens={allScreens} />}

      <StepSection title="Checks · DPDP S.5 & S.6" term="checks" data-section="checks">
        {lintBlockers.length > 0 && (
          <p className="text-sm text-critical">{`${lintBlockers.length} must be fixed before it can be sent for approval or published.`}</p>
        )}
        <Checklist items={items} summary={`${passing} of ${checks.length} checks pass`} />
      </StepSection>

      <StepSection title="What changes" description="Compared with the version that is live now.">
        <VersionChanges screen={screen} />
      </StepSection>

      {progress && (
        <StepSection title="On the way to going live" term="approval">
          <PublishSteps steps={progress.steps} />
        </StepSection>
      )}
    </div>
  );
}
