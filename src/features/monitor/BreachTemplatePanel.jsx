import React, { useState } from 'react';
import { Copy } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { MonitorPanel } from './MonitorPanel.jsx';

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'bn', label: 'বাংলা' }
];

/**
 * The principal notification letter for a breach, in English, Hindi or
 * Bengali. Copy puts the body on the clipboard; the toast shows either way,
 * as before.
 */
export function BreachTemplatePanel({ templates }) {
  const [language, setLanguage] = useState('en');
  const template = templates?.[language];

  function copyTemplate() {
    navigator.clipboard?.writeText?.(template.body)?.catch?.(() => {});
    toast('Template copied');
  }

  return (
    <MonitorPanel
      title="Breach notice template"
      hint="Principal notification letter"
      actions={(
        <select
          aria-label="Template language"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className="h-8 border border-input bg-card px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {LANGUAGES.map((option) => (
            <option key={option.value} value={option.value} lang={option.value}>{option.label}</option>
          ))}
        </select>
      )}
    >
      {template ? (
        <div className="flex flex-col items-start gap-3">
          <div
            lang={language}
            className="max-h-64 w-full overflow-y-auto whitespace-pre-wrap bg-muted p-3 text-sm text-foreground"
            tabIndex={0}
            aria-label="Template text"
          >
            {template.body}
          </div>
          <Button variant="outline" size="sm" onClick={copyTemplate}>
            <Copy aria-hidden="true" />
            Copy template
          </Button>
        </div>
      ) : (
        <EmptyState className="p-0" title="The template appears after the first analysis run." />
      )}
    </MonitorPanel>
  );
}
