import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AppWindow } from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { useUiData } from '../../hooks/useUiData.js';
import { useUnsavedChangesGuard } from '../../hooks/useUnsavedChangesGuard.js';
import { hasPermission } from '../../lib/permissions.js';
import { EmptyState } from '../../components/display/EmptyState.jsx';
import { UnsavedChangesDialog } from '../../components/layout/SaveBar.jsx';
import { ConsentSkeleton } from './ConsentSkeleton.jsx';
import { useConsentDesigner } from './designer/useConsentDesigner.js';
import { useConsentData } from './designer/useConsentData.js';
import { ScreensList } from './designer/ScreensList.jsx';
import { ConsentDesigner } from './designer/ConsentDesigner.jsx';
import { STEP_IDS } from './designer/designerSteps.js';
import { loadFailedTitle } from '@/lib/errorCopy.js';

// /consent — the consent screens of the application chosen in the sidebar,
// and the designer that edits one of them (docs/SCREEN_SPECS.md §5).
// The page data from GET /ui/consent gives the crumb, the intro, the four
// brand colours and the preview note.
export function ConsentManagerPage() {
  const { data, loading, error, retry } = useUiData('consent');
  // The screens, purposes, notices and organization are asked for now, in the
  // same round as /ui/consent, not after it answers (2026-12-08).
  const consentData = useConsentData(loading ? undefined : data);
  if (loading) return <ConsentSkeleton />;
  if (error) {
    return (
      <EmptyState variant="error" title={loadFailedTitle('Consent manager')} description={error}
        action={{ label: 'Retry', onClick: retry }} />
    );
  }
  if (!data) {
    return (
      <EmptyState variant="no-run" title="No analysis run yet"
        description="Runs appear here when the analysis agents upload one. Settings → Analysis runs → How to connect from Python shows how." />
    );
  }
  return <ConsentManager pageData={data} consentData={consentData} />;
}

// No application at all: the same message as Notice design (2026-11-12).
function NoApplication() {
  const navigate = useNavigate();
  const canAdd = useSelector((s) => hasPermission(s.auth?.user, 'applications_manage'));
  return (
    <EmptyState icon={AppWindow} title="No application yet"
      description={canAdd
        ? 'Consent screens belong to an application. Add your first application, then come back here.'
        : 'Consent screens belong to an application, and there is none yet. Ask an Organization Admin to add one.'}
      action={canAdd ? { label: 'Add an application', onClick: () => navigate('/settings/applications') } : undefined} />
  );
}

function ConsentManager({ pageData, consentData }) {
  usePageMeta({ title: 'Consent manager', crumb: pageData.crumb });
  const designer = useConsentDesigner(pageData, consentData);
  const [searchParams, setSearchParams] = useSearchParams();

  // Nothing is saved automatically (D-09): warn before edits are lost.
  let hasUnsavedWork = false;
  for (const screen of designer.screens) {
    if (screen.edited || !screen.server_id) hasUnsavedWork = true;
  }
  const guard = useUnsavedChangesGuard(hasUnsavedWork);

  // The designer is open while ?screen= names a screen of this application;
  // ?step= is the step shown.
  const openParam = searchParams.get('screen');
  const openScreen = openParam
    ? designer.allScreens.find((s) => s.server_id === openParam || s.rowKey === openParam)
    : null;
  const stepParam = searchParams.get('step');
  const step = STEP_IDS.includes(stepParam) ? stepParam : STEP_IDS[0];

  function showDesigner(screen, nextStep = STEP_IDS[0]) {
    designer.setSelectedKey(screen.rowKey);
    setSearchParams((params) => {
      const next = new URLSearchParams(params);
      next.set('screen', screen.server_id || screen.rowKey);
      next.set('step', nextStep);
      // The table's ?sel= (a copied row link) has done its job: drop it, or
      // the table would open this screen again on the way back to the list.
      next.delete('sel');
      return next;
    });
  }

  function showStep(nextStep) {
    setSearchParams((params) => {
      const next = new URLSearchParams(params);
      next.set('step', nextStep);
      return next;
    });
  }

  function showList() {
    setSearchParams((params) => {
      const next = new URLSearchParams(params);
      next.delete('screen');
      next.delete('step');
      return next;
    });
  }

  // Keeps the designer and the URL on the same screen: a deep link selects its
  // screen, and a screen that is gone (another application, archived) shows
  // the application's first screen instead (bug B-6).
  const openKey = openScreen?.rowKey;
  React.useEffect(() => {
    if (!openParam || !designer.screensLoaded) return;
    if (openKey) {
      if (openKey !== designer.selectedKey) designer.setSelectedKey(openKey);
      return;
    }
    const fallback = designer.allScreens.find((s) => s.rowKey === designer.selectedKey) || designer.allScreens[0];
    if (fallback) showDesigner(fallback, step);
    else showList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openParam, openKey, designer.screensLoaded, designer.appId]);

  let content;
  if (designer.appsLoaded && designer.apps.length === 0) content = <NoApplication />;
  else if (!designer.appsLoaded || !designer.screensLoaded) content = <ConsentSkeleton />;
  else if (openScreen && designer.screen) {
    content = (
      <ConsentDesigner designer={designer} pageData={pageData} step={step}
        onStepChange={showStep} onBack={showList} onOpenScreen={showDesigner} />
    );
  } else {
    content = <ScreensList designer={designer} pageData={pageData} onOpenScreen={showDesigner} />;
  }

  return (
    <>
      {content}
      <UnsavedChangesDialog blocker={guard.blocker} />
    </>
  );
}
