import React, { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '../../../components/primitives/button.jsx';
import { StatusBadge } from '../../../components/display/StatusBadge.jsx';
import { StepRail } from '../../../components/flows/StepRail.jsx';
import { Input } from '../../../components/primitives/input.jsx';
import { ScreenLayout, PageHeader } from '../../../components/layout/PageHeader.jsx';
import { statusLabel } from './screenModel.js';
import { STEPS, stepDescriptions, stepStates } from './designerSteps.js';
import { DesignerPreview } from './DesignerPreview.jsx';
import { DesignerActionBar } from './DesignerActionBar.jsx';
import { PurposesStep } from './steps/PurposesStep.jsx';
import { NoticeLanguagesStep } from './steps/NoticeLanguagesStep.jsx';
import { BrandingStep } from './steps/BrandingStep.jsx';
import { ReviewStep } from './steps/ReviewStep.jsx';
import { formatExact } from '@/lib/relativeTime.js';
import { PHONE_QUERY, useMediaQuery } from '@/hooks/useMediaQuery.js';

// The editor heading's status: sentence case ("Pending approval", "Published · v2").
function headingStatus(screen) {
  const text = statusLabel(screen);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function StepBody({ step, designer, pageData, onStepChange }) {
  if (step === 'notice') return <NoticeLanguagesStep designer={designer} />;
  if (step === 'branding') return <BrandingStep designer={designer} brandAccents={designer.brandAccents.length ? designer.brandAccents : pageData.brand_accents} />;
  if (step === 'review') return <ReviewStep designer={designer} onStepChange={onStepChange} />;
  return <PurposesStep designer={designer} />;
}

// The screen's name, in the header on every step (2026-12-22: it was the
// Basics step's). It is the heading people see on the widget; check C1
// needs one, and its Fix on Review puts the cursor here.
function ScreenNameField({ screen, appName, editScreen }) {
  const missing = !String(screen.name || '').trim();
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2" data-field="screen-name">
      <label htmlFor="consent-screen-name" className="shrink-0 text-xs font-medium text-muted-foreground">Screen name</label>
      <Input id="consent-screen-name" value={screen.name} title={screen.name}
        aria-invalid={missing || undefined}
        aria-describedby={missing ? 'consent-screen-name-help' : undefined}
        placeholder="Name the screen"
        className="h-8 min-w-[12rem] max-w-[22rem] flex-1 text-base font-semibold"
        onChange={(event) => editScreen({ name: event.target.value })} />
      {missing && <span id="consent-screen-name-help" className="shrink-0 text-xs text-critical">A name is required (check C1).</span>}
      {appName && <span className="hidden min-w-0 truncate text-xs text-muted-foreground lg:inline" title="Change it with the application switcher in the sidebar.">{appName}</span>}
    </div>
  );
}

/**
 * The designer (docs/SCREEN_SPECS.md §5): the steps on the left, the step's
 * form in the centre and the live preview on the right, each scrolling on its
 * own; the action bar sits under the form on every step.
 */
export function ConsentDesigner({ designer, pageData, step, onStepChange, onBack }) {
  // On a phone the steps run across the top (scrolling sideways) instead of
  // taking a 220px column beside the form (DESIGN.md §6, review R-01).
  const isPhone = useMediaQuery(PHONE_QUERY);
  const { screen, checks, otherLanguages, languagesDone, nothingToPublish } = designer;
  const formRef = useRef(null);
  const stepIndex = STEPS.findIndex((candidate) => candidate.id === step);
  const previousStep = STEPS[stepIndex - 1];
  const nextStep = STEPS[stepIndex + 1];

  // A new step starts at the top of the form.
  useEffect(() => { formRef.current?.scrollTo?.({ top: 0 }); }, [step]);

  const descriptions = stepDescriptions({ screen, checks, languagesTotal: otherLanguages.length, languagesDone });
  const railSteps = stepStates({ screen, checks, languagesLeft: otherLanguages.length - languagesDone, nothingToPublish })
    .map((railStep) => ({ ...railStep, description: descriptions[railStep.id] }));

  return (
    <ScreenLayout>
      <PageHeader>
        <div className="flex min-w-0 flex-1 items-center gap-3" data-designer-header="">
          <Button type="button" variant="ghost" size="sm" onClick={onBack} aria-label="Back to consent screens" className="-ml-2.5">
            <ArrowLeft aria-hidden="true" />
            Screens
          </Button>
          <span aria-hidden="true" className="h-5 w-px bg-border" />
          <ScreenNameField screen={screen} appName={designer.appName} editScreen={designer.editScreen} />
          <StatusBadge status={screen.status} label={headingStatus(screen)} />
          <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground" data-testid="screen-updated">
            {screen.server_id ? `updated ${formatExact(screen.updated) || screen.updated}` : 'not saved yet'}
          </span>
        </div>
      </PageHeader>

      {/* Three columns from 1280px: steps, form, preview; the action bar runs
          under the steps and the form. Narrower, the preview sits underneath.
          On a phone everything stacks: steps, form, action bar, preview. */}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,3fr)_auto_minmax(0,2fr)] md:grid-cols-[220px_minmax(0,1fr)] md:grid-rows-[minmax(0,3fr)_auto_minmax(0,2fr)] xl:grid-cols-[200px_minmax(0,1fr)_400px] xl:grid-rows-[minmax(0,1fr)_auto] 2xl:grid-cols-[240px_minmax(0,1fr)_480px]">
        <nav aria-label="Designer steps" className="col-start-1 row-start-1 min-h-0 overflow-x-auto border-b border-border p-2 md:overflow-x-visible md:overflow-y-auto md:border-b-0 md:border-r md:p-3">
          <StepRail
            steps={railSteps}
            currentId={step}
            onSelect={onStepChange}
            orientation={isPhone ? 'horizontal' : 'vertical'}
            className={isPhone ? 'min-w-[640px]' : undefined}
          />
        </nav>

        <div className="col-start-1 row-start-2 flex min-h-0 min-w-0 flex-col md:col-start-2 md:row-start-1">
          <div ref={formRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6" data-scroll-region="designer-form" data-step-body={step}>
            <StepBody step={step} designer={designer} pageData={pageData} onStepChange={onStepChange} />
            <div className="mt-10 flex items-center gap-2 border-t border-border pt-4">
              {previousStep && (
                <Button type="button" variant="ghost" onClick={() => onStepChange(previousStep.id)}>
                  <ArrowLeft aria-hidden="true" />
                  {previousStep.label}
                </Button>
              )}
              {nextStep && (
                <Button type="button" variant="outline" className="ml-auto" onClick={() => onStepChange(nextStep.id)}>
                  {`Next: ${nextStep.label}`}
                  <ArrowRight aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="col-start-1 row-start-3 min-w-0 md:col-span-2 md:row-start-2">
          <DesignerActionBar designer={designer} />
        </div>

        <div className="col-start-1 row-start-4 flex min-h-0 md:col-span-2 md:row-start-3 xl:col-span-1 xl:col-start-3 xl:row-span-2 xl:row-start-1">
          <DesignerPreview designer={designer} />
        </div>
      </div>
    </ScreenLayout>
  );
}
