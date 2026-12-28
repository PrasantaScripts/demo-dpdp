import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { useTheme } from '@/components/theme/ThemeProvider.jsx';
import { readDefaultDensity, writeDefaultDensity } from '@/components/data-table/useTablePrefs.js';
import { useMediaQuery } from '@/hooks/useMediaQuery.js';
import { cn } from '@/lib/utils.js';

// Settings → Appearance (docs/SCREEN_SPECS.md §15): theme, the default row
// density for tables and reduced motion. Each choice applies at once and is
// remembered in this browser (localStorage); nothing is sent to the server,
// so there is no save bar.

// The preview mocks use the theme's own colours (styles/tokens.css), written
// out here so a light preview stays light while the app is dark and back.
const PREVIEW_COLOURS = {
  light: {
    background: 'oklch(0.985 0.002 85)',
    sidebar: 'oklch(0.975 0.003 80)',
    card: 'oklch(1 0 0)',
    border: 'oklch(0.905 0.006 75)',
    line: 'oklch(0.22 0.012 60 / 0.55)',
    faint: 'oklch(0.50 0.012 60 / 0.35)',
    primary: 'oklch(0.57 0.175 42)'
  },
  dark: {
    background: 'oklch(0.165 0.006 60)',
    sidebar: 'oklch(0.145 0.006 60)',
    card: 'oklch(0.195 0.006 60)',
    border: 'oklch(1 0 0 / 0.10)',
    line: 'oklch(0.93 0.006 80 / 0.6)',
    faint: 'oklch(0.70 0.010 70 / 0.35)',
    primary: 'oklch(0.70 0.160 50)'
  }
};

/** A small square picture of the desk in one theme: sidebar, header, a button and table rows. */
function ThemeMock({ colours, className, style }) {
  return (
    <div className={cn('absolute inset-0 flex', className)} style={{ background: colours.background, ...style }}>
      <div className="flex w-[30%] flex-col gap-1.5 p-2" style={{ background: colours.sidebar, borderRight: `1px solid ${colours.border}` }}>
        <span className="h-1.5 w-3/4" style={{ background: colours.line }} />
        <span className="mt-1 h-1 w-full" style={{ background: colours.faint }} />
        <span className="h-1 w-5/6" style={{ background: colours.faint }} />
        <span className="h-1 w-2/3" style={{ background: colours.faint }} />
        <span className="h-1 w-4/5" style={{ background: colours.faint }} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-[18%] items-center gap-1.5 px-2" style={{ borderBottom: `1px solid ${colours.border}` }}>
          <span className="h-1.5 w-1/3" style={{ background: colours.line }} />
          <span className="ml-auto h-2.5 w-5" style={{ background: colours.primary }} />
        </div>
        <div className="m-2 flex flex-1 flex-col" style={{ background: colours.card, border: `1px solid ${colours.border}` }}>
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex flex-1 items-center gap-1.5 px-1.5" style={{ borderBottom: row < 3 ? `1px solid ${colours.border}` : 'none' }}>
              <span className="h-1 w-1/4" style={{ background: row === 0 ? colours.line : colours.faint }} />
              <span className="ml-auto h-1 w-1/5" style={{ background: colours.faint }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ThemePreview({ value }) {
  return (
    <div className="relative aspect-square w-full overflow-hidden border border-border" aria-hidden="true">
      {value === 'system' ? (
        <>
          <ThemeMock colours={PREVIEW_COLOURS.dark} />
          {/* System: the left half light, the right half dark. */}
          <ThemeMock colours={PREVIEW_COLOURS.light} style={{ clipPath: 'inset(0 50% 0 0)' }} />
        </>
      ) : (
        <ThemeMock colours={PREVIEW_COLOURS[value]} />
      )}
    </div>
  );
}

const THEME_CHOICES = [
  { value: 'light', label: 'Light', hint: 'Always light' },
  { value: 'dark', label: 'Dark', hint: 'Always dark' },
  { value: 'system', label: 'System', hint: 'Follows your computer' }
];

/** One theme card: a native radio (so arrows move between cards), the preview and its name. */
function ThemeCard({ choice, checked, onSelect }) {
  const inputId = `appearance-theme-${choice.value}`;
  return (
    <label
      htmlFor={inputId}
      className={cn(
        'group relative flex cursor-pointer flex-col gap-2 border bg-card p-2 state-layer',
        'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background',
        checked ? 'border-primary' : 'border-border'
      )}
      data-theme-card={choice.value}
      data-checked={checked ? 'true' : 'false'}
    >
      <input
        id={inputId}
        type="radio"
        name="appearance-theme"
        value={choice.value}
        checked={checked}
        onChange={() => onSelect(choice.value)}
        className="sr-only"
        // A native radio, visually hidden (the card shows the choice); radios are an allowed round shape.
        data-shape="round"
      />
      <ThemePreview value={choice.value} />
      <span className="flex items-center gap-2 px-0.5">
        <span className="grid min-w-0 flex-1">
          <span className="text-sm font-medium text-foreground">{choice.label}</span>
          <span className="text-xs text-muted-foreground">{choice.hint}</span>
        </span>
        {checked && <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />}
      </span>
    </label>
  );
}

/** A choice in a short list of options: a native radio, its label and one line under it. */
function OptionRow({ name, value, checked, onSelect, label, hint, children }) {
  const inputId = `${name}-${value}`;
  return (
    <label htmlFor={inputId} className="flex cursor-pointer items-start gap-3 px-3 py-3 state-layer">
      <input
        id={inputId}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        data-shape="round"
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

/** Three table rows at the option's height, scaled down. */
function DensityPreview({ density }) {
  const rowHeight = density === 'compact' ? 'h-[9px]' : 'h-[11px]';
  return (
    <span className="hidden w-20 shrink-0 flex-col border border-border bg-card sm:flex" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <span key={row} className={cn('flex items-center gap-1 border-b border-border px-1 last:border-b-0', rowHeight)}>
          <span className="h-px w-1/3 bg-muted-foreground/60" />
          <span className="ml-auto h-px w-1/5 bg-muted-foreground/40" />
        </span>
      ))}
    </span>
  );
}

const DENSITY_CHOICES = [
  { value: 'comfortable', label: 'Comfortable', hint: '44px rows. Easier to scan.' },
  { value: 'compact', label: 'Compact', hint: '36px rows. More rows on screen.' }
];

const MOTION_CHOICES = [
  { value: 'system', label: 'Follow my computer', hint: 'Use the reduce-motion setting of your operating system.' },
  { value: 'reduce', label: 'Reduce motion', hint: 'No movement: menus, sheets and dialogs only fade.' },
  { value: 'full', label: 'Allow motion', hint: 'Short movements that show what changed, even if your computer asks for less.' }
];

const OPTION_LIST_CLASS = 'max-w-2xl divide-y divide-border border border-border bg-card';

export function AppearanceTab() {
  const { theme, setTheme, motion, setMotion } = useTheme();
  const [density, setDensity] = useState(readDefaultDensity);
  const systemReducesMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  function chooseDensity(next) {
    writeDefaultDensity(next);
    setDensity(next);
  }

  return (
    <div className="flex flex-col">
      <SettingsSection title="Theme" description="Applies at once and is remembered in this browser.">
        <div role="radiogroup" aria-label="Theme" className="grid max-w-2xl grid-cols-3 gap-3">
          {THEME_CHOICES.map((choice) => (
            <ThemeCard key={choice.value} choice={choice} checked={theme === choice.value} onSelect={setTheme} />
          ))}
        </div>
      </SettingsSection>

      <SettingsSection
        title="Row density"
        description="How tall table rows are. A table you have set a density on keeps its own."
        className="mt-10"
      >
        <div role="radiogroup" aria-label="Row density" className={OPTION_LIST_CLASS}>
          {DENSITY_CHOICES.map((choice) => (
            <OptionRow key={choice.value} name="appearance-density" value={choice.value} checked={density === choice.value}
              onSelect={chooseDensity} label={choice.label} hint={choice.hint}
            >
              <DensityPreview density={choice.value} />
            </OptionRow>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection
        title="Motion"
        description={`Your computer ${systemReducesMotion ? 'asks for reduced motion' : 'allows motion'} at the moment.`}
        className="mt-10"
      >
        <div role="radiogroup" aria-label="Motion" className={OPTION_LIST_CLASS}>
          {MOTION_CHOICES.map((choice) => (
            <OptionRow key={choice.value} name="appearance-motion" value={choice.value} checked={motion === choice.value}
              onSelect={setMotion} label={choice.label} hint={choice.hint}
            />
          ))}
        </div>
      </SettingsSection>
    </div>
  );
}
