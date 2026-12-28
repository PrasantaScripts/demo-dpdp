import React, { useDeferredValue, useMemo, useState } from 'react';
import { normalizeDesign } from '../../../lib/screenDesign.js';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../../components/primitives/dialog.jsx';
import { normalizePurposeKey } from '../../../lib/purposeKey.js';
import { SdkPreview } from '../SdkPreview.jsx';
import { sdkPreviewScreen } from '../sdkPreviewScreen.js';
import { scenarioFor, scenariosFor } from '../previewScenarios.js';
import { translationState } from './screenModel.js';
import { PreviewStage } from './PreviewStage.jsx';
import { PreviewToolbar } from './PreviewToolbar.jsx';

// Where the widget sits: an embedded form inside the page, the preference
// centre centred, a banner as its bar, a modal where its design says.
function placementOf(widgetKind, design) {
  if (widgetKind === 'form') return 'inline';
  if (widgetKind === 'prefcenter') return 'center';
  if (widgetKind === 'banner') return 'banner';
  return design?.styles?.placement === 'bottom' ? 'bottom' : 'center';
}

const CAPTIONS = {
  first: 'Toggles start off: nobody is opted in until they choose.',
  chosen: 'A switched-on purpose lights up the data it shares; the tally counts what is on.',
  failed: 'If saving fails, the widget says so and stays open; the same button tries again.',
  none: 'Toggles start at each person’s current choices (none in this preview); Save sends only what they change.',
  given: 'Each purpose shows what the person holds now, with the date.',
  withdrawing: 'Saving a purpose switched off asks to confirm the withdrawal before anything is sent.',
  bar: 'A bar at the bottom: Reject all and Accept all weigh the same; Manage preferences opens every purpose.',
  manage: 'Manage preferences opens this screen in full, every switch off; Esc goes back to the bar.'
};

/**
 * The live preview (docs/SCREEN_SPECS.md §5): the real SDK renderer
 * (SdkPreview) on a stage — a desktop window or a phone with a host page
 * behind the widget — with the widget type, its state, the host page's
 * theme and the language to show. "Open large preview" shows the same stage
 * at desktop width.
 */
export function DesignerPreview({ designer }) {
  const [device, setDevice] = useState('desktop');
  const [hostTheme, setHostTheme] = useState('light');
  const [wantedScenario, setScenario] = useState('');
  const [expanded, setExpanded] = useState(false);
  const {
    screen, screenTypes, shownWidget, setPreviewWidget, widgetKind, chosenLanguages,
    previewLanguage, setPreviewLang, design, appName, grievance, noticeByPurpose
  } = designer;

  const mode = widgetKind === 'prefcenter' ? 'prefcenter' : 'ask';
  // A banner has its own states: the bar, and Manage preferences open.
  const kind = widgetKind === 'banner' ? 'banner' : mode;
  const scenario = scenarioFor(kind, wantedScenario);
  const placement = placementOf(widgetKind, design);
  const notTranslated = previewLanguage !== 'en' && translationState(screen, previewLanguage) === 'none';

  const preview = {
    title: `Live preview · ${shownWidget}`,
    device, setDevice, hostTheme, setHostTheme, screenTypes, shownWidget, setPreviewWidget,
    scenarios: scenariosFor(kind), scenario, setScenario,
    languages: chosenLanguages, language: previewLanguage, setLanguage: setPreviewLang
  };

  // The screen as the SDK draws it (2026-12-08). Built only when the screen or
  // a preview setting changes, not on every render of the designer, and from
  // a deferred copy of the screen: while someone types, React draws the
  // editor first and catches the preview up when the keys stop, instead of
  // rebuilding and redrawing the widget on every key.
  const deferredScreen = useDeferredValue(screen);
  const sdkScreen = useMemo(() => sdkPreviewScreen({
    screen: { ...deferredScreen, widget: shownWidget },
    // The same design the designer works out (normalizeDesign of the screen's own).
    design: normalizeDesign(deferredScreen.design),
    accentHex: deferredScreen.accent_hex,
    logoUrl: deferredScreen.logo_url,
    language: previewLanguage,
    noticeFor: (key) => noticeByPurpose[normalizePurposeKey(key)] || null,
    device
  }), [deferredScreen, shownWidget, previewLanguage, noticeByPurpose, device]);

  // The stage at one size; the widget is drawn for the frame it sits in.
  function stage(size) {
    // Drawn by the SDK itself — the same code that shows the widget in the
    // application — so the preview is what a user will see.
    const widget = (
      <SdkPreview screen={sdkScreen} mode={mode} scenario={scenario}
        language={previewLanguage} applicationName={appName} grievance={grievance} />
    );
    return <PreviewStage device={device} hostTheme={hostTheme} placement={placement} appName={appName} widget={widget} size={size} />;
  }

  return (
    <aside aria-label="Live preview" className="flex min-h-0 min-w-0 flex-1 flex-col border-t border-border bg-muted xl:border-l xl:border-t-0">
      <PreviewToolbar preview={preview} onExpand={() => setExpanded(true)} />

      <div className="min-h-0 flex-1 overflow-y-auto p-4" data-scroll-region="preview">
        {notTranslated && (
          <p className="mb-3 text-center text-sm text-muted-foreground">Not translated yet — press Translate to fill this language in.</p>
        )}
        {!expanded && stage('pane')}
        <p className="mx-auto mt-3 max-w-[420px] text-center text-xs text-muted-foreground">
          {`${CAPTIONS[scenario]} Try the toggles — preview only, nothing is saved.`}
        </p>
      </div>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="flex w-[min(1240px,calc(100vw-48px))] max-w-none flex-col gap-0 p-0">
          <div className="px-6 pb-2 pt-5 pr-14">
            <DialogTitle>{`Large preview · ${shownWidget}`}</DialogTitle>
            <DialogDescription>The widget as your users will see it, at full size. Nothing is saved.</DialogDescription>
          </div>
          <PreviewToolbar preview={{ ...preview, title: '' }} />
          <div className="bg-muted p-6">{stage('large')}</div>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
