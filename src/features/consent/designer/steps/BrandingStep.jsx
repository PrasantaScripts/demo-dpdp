import React, { useEffect, useState } from 'react';
import { Input } from '../../../../components/primitives/input.jsx';
import { Label } from '../../../../components/primitives/label.jsx';
import { Checkbox } from '../../../../components/primitives/checkbox.jsx';
import { RadioGroup, RadioGroupItem } from '../../../../components/primitives/radio-group.jsx';
import { cn } from '@/lib/utils';
import { contrastRatio, parseHex, textOnAccent } from '@dpdp/consent-sdk/src/theme.js';
import { StepIntro, StepSection } from './StepSection.jsx';
import { Link } from 'react-router-dom';
import { POLICY_TITLES, policyStatus } from '@/lib/policies.js';

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

const sameColour = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

// What the widget will put on this colour (the SDK's own rule, theme.js):
// white when it reads at 4.5:1, near-black otherwise.
function AccentCheck({ accent }) {
  const colour = parseHex(accent);
  if (!colour) return null;
  const text = textOnAccent(accent);
  const ratio = contrastRatio(colour, parseHex(text)).toFixed(1);
  const whiteRatio = contrastRatio(colour, parseHex('#ffffff')).toFixed(1);
  const explanation = text === '#ffffff'
    ? `The widget's buttons use white text on this colour (${ratio}:1).`
    : `The widget's buttons use near-black text on this colour (${ratio}:1): white would be ${whiteRatio}:1, under the 4.5:1 minimum.`;
  return (
    <div className="flex items-center gap-3" data-accent-check={text}>
      {/* The customer's own colour and the text the SDK picks for it: data, not tokens. */}
      <span aria-hidden="true" className="inline-flex h-9 shrink-0 items-center px-3 text-sm font-semibold" style={{ background: accent, color: text }}>I agree</span>
      <p className="text-xs text-muted-foreground">{explanation}</p>
    </div>
  );
}

const LAUNCHER_CORNERS = [
  { value: 'bottom-right', label: 'Bottom right' },
  { value: 'bottom-left', label: 'Bottom left' }
];

/**
 * The launcher (2026-12-22): the round button the SDK puts in a corner of
 * every page of the application, which opens the preference centre — so
 * people can change or withdraw consent at any time (S.6(4)). The host can
 * still turn it off in DpdpConsent.init({ launcher: false }).
 */
function LauncherSettings({ launcher, onChange }) {
  return (
    <StepSection title="Launcher" description="A round button in a corner of every page that opens the preference centre, so people can change or withdraw their consent at any time.">
      <div className="flex items-start gap-2">
        <Checkbox id="consent-launcher-show" checked={launcher.show} className="mt-0.5"
          onCheckedChange={(checked) => onChange({ ...launcher, show: checked === true })} />
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="consent-launcher-show">Show the launcher on every page</Label>
          <p className="text-xs text-muted-foreground">Preview it with the “Launcher” state. Your developers can still turn it off in the SDK.</p>
        </div>
      </div>
      <fieldset className="flex flex-col gap-2" disabled={!launcher.show}>
        <legend className="mb-1 text-sm font-medium text-foreground">Corner</legend>
        <RadioGroup value={launcher.position} onValueChange={(position) => onChange({ ...launcher, position })}
          className="flex flex-wrap gap-4" data-testid="launcher-position" aria-label="Launcher corner">
          {LAUNCHER_CORNERS.map((corner) => (
            <span key={corner.value} className="flex items-center gap-2">
              <RadioGroupItem id={`consent-launcher-${corner.value}`} value={corner.value} data-position={corner.value} />
              <Label htmlFor={`consent-launcher-${corner.value}`}>{corner.label}</Label>
            </span>
          ))}
        </RadioGroup>
      </fieldset>
    </StepSection>
  );
}

const SUMMARY_KINDS = ['privacy', 'terms', 'cookies', 'legitimate_uses'];

/**
 * "More information" (2026-12-22): which of the application's documents its
 * consent screens link to. They belong to the application, not to one screen,
 * so they are set in Notice design → Policies & legal and only listed here.
 */
export function MoreInformationSummary({ documents }) {
  const byKind = {};
  for (const document of documents || []) byKind[document.kind] = document;
  return (
    <StepSection title="More information" description="Documents every consent screen of this application links to, and the uses without consent it lists. They are the same on every screen.">
      <ul aria-label="Documents on the consent screens" className="flex flex-col gap-1 text-sm">
        {SUMMARY_KINDS.map((kind) => (
          <li key={kind} className="text-foreground">
            {`${POLICY_TITLES[kind]} · ${byKind[kind] ? policyStatus(byKind[kind]).label : 'Off'}`}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        People see only what is published and switched on.{' '}
        <Link to="/notices/policies" className="text-primary underline decoration-1 underline-offset-4 hover:decoration-2">Open Policies &amp; legal</Link>
      </p>
    </StepSection>
  );
}

/**
 * Step 3: the widget's accent colour (the four swatches from /ui/consent or
 * any 6-digit hex), its logo and the launcher. They style the consent widget
 * only, never this app.
 */
export function BrandingStep({ designer, brandAccents }) {
  const { screen, editScreen } = designer;
  // What is typed in the hex box; applied once it is a valid colour.
  const [hexDraft, setHexDraft] = useState(screen.accent_hex || '');
  useEffect(() => { setHexDraft(screen.accent_hex || ''); }, [screen.rowKey, screen.accent_hex]);
  const hexInvalid = hexDraft !== '' && !HEX_PATTERN.test(hexDraft);
  const isSwatch = brandAccents.some((colour) => sameColour(colour, screen.accent_hex));

  function typeHex(value) {
    setHexDraft(value);
    if (HEX_PATTERN.test(value) && !sameColour(value, screen.accent_hex)) editScreen({ accent_hex: value });
  }

  return (
    <div className="flex flex-col gap-8">
      <StepIntro title="Branding">
        Match the widget to your app. These settings change the consent widget only, as the preview shows.
      </StepIntro>

      <StepSection title="Brand accent" description="The colour of the widget's buttons, switches and links.">
        <div role="radiogroup" aria-label="Brand accent" className="flex flex-wrap items-center gap-2">
          {brandAccents.map((colour) => {
            const selected = sameColour(colour, screen.accent_hex);
            return (
              <button key={colour} type="button" role="radio" aria-checked={selected} aria-label={colour} title={colour}
                data-swatch={colour}
                onClick={() => { if (!selected) editScreen({ accent_hex: colour }); }}
                className={cn('grid size-9 place-items-center border-2', selected ? 'border-foreground' : 'border-transparent')}>
                {/* The swatch shows the customer's own colour: data, not a design token. */}
                <span className="block size-7" style={{ background: colour }} />
              </button>
            );
          })}
          {!isSwatch && <span className="ml-2 text-sm text-muted-foreground">A custom colour is in use.</span>}
        </div>
        <div className="flex max-w-xs flex-col gap-1.5">
          <Label htmlFor="consent-accent-hex">Custom colour</Label>
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="size-9 shrink-0 border border-input" style={{ background: HEX_PATTERN.test(hexDraft) ? hexDraft : 'transparent' }} />
            <Input id="consent-accent-hex" value={hexDraft} className="font-mono" spellCheck={false}
              aria-invalid={hexInvalid || undefined} aria-describedby="consent-accent-hex-help"
              onChange={(event) => typeHex(event.target.value.trim())} />
          </div>
          <p id="consent-accent-hex-help" className={cn('text-xs', hexInvalid ? 'text-critical' : 'text-muted-foreground')}>
            {hexInvalid ? 'Use a 6-digit hex colour, for example #e05a00.' : 'A 6-digit hex colour, for example #e05a00.'}
          </p>
        </div>
        <AccentCheck accent={screen.accent_hex} />
      </StepSection>

      <StepSection title="Logo" description="Shown in the widget header when the screen template includes a logo.">
        <div className="flex max-w-md flex-col gap-1.5">
          <Label htmlFor="consent-logo-url">Logo URL</Label>
          <Input id="consent-logo-url" type="url" placeholder="https://" value={screen.logo_url || ''} spellCheck={false}
            aria-describedby="consent-logo-url-help"
            onChange={(event) => editScreen({ logo_url: event.target.value.trim() || null })} />
          <p id="consent-logo-url-help" className="text-xs text-muted-foreground">Must start with https:// to be shown. Leave empty for no logo.</p>
        </div>
      </StepSection>

      <LauncherSettings launcher={screen.launcher || { show: true, position: 'bottom-right' }}
        onChange={(launcher) => editScreen({ launcher })} />

      {/* Once the application's documents have loaded (useConsentData). */}
      {Array.isArray(designer.policyDocuments) && <MoreInformationSummary documents={designer.policyDocuments} />}
    </div>
  );
}
