import React from 'react';
import { Lock, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/primitives/button.jsx';
import { supportContactAction } from '@/config/deploymentConfig.js';
import { usePageMeta } from '@/hooks/usePageMeta.js';

/**
 * Shown on a module's page when the module is not enabled for this
 * deployment (docs/DESIGN.md §10). Never used for permission errors.
 * @param {{ module: import('@/config/modules.js').ModuleDefinition }} props
 */
export function LockedState({ module }) {
  usePageMeta({ title: module.label, crumb: 'Not enabled for your organization' });
  const contact = supportContactAction();
  const Icon = module.icon;

  async function copyContact() {
    try {
      await navigator.clipboard.writeText(contact.text);
      toast('Contact copied', { description: contact.text });
    } catch {
      toast('Contact Humaineeti', { description: contact.text });
    }
  }

  return (
    <section className="flex h-full min-h-0 items-center justify-center p-6" data-locked-module={module.id}>
      <div className="grid w-full max-w-[880px] grid-cols-1 border border-border bg-card md:grid-cols-[1fr_1fr]">
        <div className="flex flex-col gap-4 p-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Lock className="size-4" aria-hidden="true" />
            Not enabled for your organization
          </div>
          <h2 className="text-xl font-semibold text-foreground">{module.label}</h2>
          <p className="text-base text-muted-foreground">{module.summary}</p>
          <div>
            {contact.kind === 'link' ? (
              <Button asChild>
                <a href={contact.href}><Mail aria-hidden="true" />Request access from Humaineeti</a>
              </Button>
            ) : (
              <Button onClick={copyContact}><Mail aria-hidden="true" />Request access from Humaineeti</Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">Contact: {contact.label}</p>
        </div>
        {/* A quiet preview built from UI fragments: the module's own icon and table rows. */}
        <div aria-hidden="true" className="hidden border-l border-border bg-muted/60 p-6 md:block">
          <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Icon className="size-4" /> Preview
          </div>
          <div className="border border-border bg-card">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-3 border-b border-border px-3 py-3 last:border-b-0">
                <span className="h-2 w-2 bg-border" />
                <span className="h-2 bg-muted" style={{ width: `${40 + ((row * 17) % 35)}%` }} />
                <span className="ml-auto h-2 w-12 bg-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
