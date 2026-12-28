import React from 'react';
import { Maximize2, Monitor, Moon, Smartphone, Sun } from 'lucide-react';
import { Button } from '../../../components/primitives/button.jsx';
import { ToggleGroup, ToggleGroupItem } from '../../../components/primitives/toggle-group.jsx';
import { cn } from '@/lib/utils';
import { LanguageTabs } from '../LanguageTabs.jsx';

// One group of square choice chips: the widget type, or the state shown.
function ChoiceGroup({ label, options, value, onChange, testId }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid={testId} role="group" aria-label={label}>
      <span className="pr-1 text-xs text-muted-foreground">{label}</span>
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={option.id === value} data-choice={option.id}
          className={cn('inline-flex h-7 items-center border px-2 text-sm',
            option.id === value ? 'border-primary bg-primary/10 text-foreground' : 'border-input bg-card text-foreground state-layer')}
          onClick={() => onChange(option.id)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * The preview's controls: the device frame and the host page's theme, which
 * widget type and state to show, and the language. The groups wrap onto
 * their own lines in the narrow pane and share one line in the large
 * preview. `title` and `onExpand` are left out inside the large preview.
 */
export function PreviewToolbar({ preview, onExpand }) {
  const {
    title, device, setDevice, hostTheme, setHostTheme, screenTypes, shownWidget, setPreviewWidget,
    scenarios, scenario, setScenario, languages, language, setLanguage
  } = preview;
  return (
    <div className="flex shrink-0 flex-col gap-2.5 border-b border-border bg-card px-4 py-3">
      {(title || onExpand) && (
        <div className="flex items-center gap-2">
          <h3 className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{title}</h3>
          {onExpand && (
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Open large preview" onClick={onExpand}>
              <Maximize2 aria-hidden="true" />
            </Button>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
        <div className="flex items-center gap-2">
          <ToggleGroup type="single" size="sm" value={device} aria-label="Preview frame"
            onValueChange={(value) => { if (value) setDevice(value); }}>
            <ToggleGroupItem value="desktop" aria-label="Desktop"><Monitor aria-hidden="true" /></ToggleGroupItem>
            <ToggleGroupItem value="mobile" aria-label="Mobile"><Smartphone aria-hidden="true" /></ToggleGroupItem>
          </ToggleGroup>
          <span aria-hidden="true" className="h-5 w-px bg-border" />
          <ToggleGroup type="single" size="sm" value={hostTheme} aria-label="Host page"
            onValueChange={(value) => { if (value) setHostTheme(value); }}>
            <ToggleGroupItem value="light" aria-label="Light page"><Sun aria-hidden="true" /></ToggleGroupItem>
            <ToggleGroupItem value="dark" aria-label="Dark page"><Moon aria-hidden="true" /></ToggleGroupItem>
          </ToggleGroup>
        </div>
        {/* One screen, several widget types: see each of them. */}
        {screenTypes.length > 1 && (
          <ChoiceGroup label="Preview as" testId="preview-types" value={shownWidget} onChange={setPreviewWidget}
            options={screenTypes.map((label) => ({ id: label, label }))} />
        )}
        <ChoiceGroup label="State" testId="preview-states" value={scenario} onChange={setScenario} options={scenarios} />
        <div className="flex flex-wrap items-center gap-1.5">
          <LanguageTabs items={languages.map((lang) => ({ code: lang.code }))}
            value={language} onChange={setLanguage} label="Preview in" />
        </div>
      </div>
    </div>
  );
}
