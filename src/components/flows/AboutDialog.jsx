import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/primitives/dialog.jsx';
import { BUILD_INFO } from '@/config/buildInfo.js';
import { getDeploymentConfig, supportContactAction } from '@/config/deploymentConfig.js';
import {
  DEPLOYMENT_NOTE, DEPLOYMENT_TYPE, OPEN_SOURCE_PACKAGES, PRODUCT_LICENCE, PRODUCT_MAKER, PRODUCT_NAME
} from '@/content/help/about.js';
import { cn } from '@/lib/utils.js';

// The product facts shown in Help → About (this dialog), the Help centre's
// About page and Settings → About (docs/SCREEN_SPECS.md §14, §15).

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-[140px_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

/** The Humaineeti contact: a link that opens in a new tab with the arrow, or the phone number as text. */
export function SupportContact() {
  const contact = supportContactAction();
  if (contact.kind !== 'link') return <span>{contact.label}</span>;
  return (
    <a
      className="inline-flex items-center gap-1 text-primary underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      href={contact.href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {contact.label}
      <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" data-icon="external" />
    </a>
  );
}

/** Version, build, deployment, licence and support, as label and value rows. */
export function AboutDetails({ className }) {
  const config = getDeploymentConfig();
  return (
    <dl className={cn('divide-y divide-border border-y border-border', className)} aria-label={`About ${PRODUCT_NAME}`}>
      <Row label="Version"><span className="font-mono">{BUILD_INFO.version}</span></Row>
      {BUILD_INFO.buildDate && <Row label="Built">{BUILD_INFO.buildDate}</Row>}
      {BUILD_INFO.commit && <Row label="Commit"><span className="font-mono">{BUILD_INFO.commit}</span></Row>}
      <Row label="Deployment">
        <span className="block">{DEPLOYMENT_TYPE}</span>
        <span className="block text-muted-foreground">{DEPLOYMENT_NOTE}</span>
      </Row>
      {config.organisationName && <Row label="Deployed for">{config.organisationName}</Row>}
      <Row label="Licence">{PRODUCT_LICENCE}</Row>
      <Row label="Made by">{PRODUCT_MAKER}</Row>
      <Row label="Support"><SupportContact /></Row>
    </dl>
  );
}

/** The open-source packages bundled into the app, with their licences. */
export function OpenSourceList({ className }) {
  return (
    <table className={cn('w-full border-y border-border text-sm', className)}>
      <caption className="sr-only">Open-source packages and their licences</caption>
      <thead>
        <tr className="border-b border-border text-left text-xs text-muted-foreground">
          <th scope="col" className="py-2 pr-3 font-medium">Package</th>
          <th scope="col" className="w-28 py-2 pr-3 font-medium">Version</th>
          <th scope="col" className="w-28 py-2 font-medium">Licence</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {OPEN_SOURCE_PACKAGES.map((item) => (
          <tr key={item.name}>
            <td className="py-2 pr-3">{item.name}</td>
            <td className="py-2 pr-3 font-mono text-xs text-muted-foreground">{item.version}</td>
            <td className="py-2 font-mono text-xs">{item.licence}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Help → About: version, build, deployment type, licence and the Humaineeti contact. */
export function AboutDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>About {PRODUCT_NAME}</DialogTitle>
          <DialogDescription className="sr-only">Version, licence and support</DialogDescription>
        </DialogHeader>
        <AboutDetails />
      </DialogContent>
    </Dialog>
  );
}
