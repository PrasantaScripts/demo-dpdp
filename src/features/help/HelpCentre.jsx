import React, { Suspense, useEffect, useId } from 'react';
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { LoadingBlock } from '@/components/display/EmptyState.jsx';
import { supportContactAction } from '@/config/deploymentConfig.js';
import { cn } from '@/lib/utils.js';
import { GUIDE_PAGES, HELP_PAGES, helpNavItemFor } from './helpNav.js';
import { ExternalLinkIcon } from './helpUi.jsx';
import { SubNavToggle, useSubNavFold } from '@/components/layout/SubNavFold.jsx';

// The Help centre frame (/help/*, docs/SCREEN_SPECS.md §14): its navigation
// on the left and the open page on the right, each scrolling on its own, in
// the same frame as Settings.

const NAV_LINK_CLASS = cn(
  'state-layer flex h-8 items-center gap-2.5 px-2 text-sm text-foreground',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
);

function NavGroup({ label, items }) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className="pt-3 first:pt-0">
      <div id={labelId} className="px-2 pb-1 text-xs font-medium text-muted-foreground">{label}</div>
      <ul className="flex flex-col gap-px">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.path}>
              <NavLink to={item.path} end={item.end} className={({ isActive }) => cn(NAV_LINK_CLASS, isActive && 'font-medium')}>
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** "Contact Humaineeti" at the foot of the navigation: a link out, or the phone number. */
function ContactLink() {
  const contact = supportContactAction();
  if (contact.kind !== 'link') {
    return (
      <p className="flex items-center gap-2.5 px-2 py-1.5 text-sm text-muted-foreground">
        <Mail className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0">Humaineeti · {contact.label}</span>
      </p>
    );
  }
  return (
    <a href={contact.href} target="_blank" rel="noopener noreferrer" className={NAV_LINK_CLASS}>
      <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">Contact Humaineeti</span>
      <ExternalLinkIcon className="text-muted-foreground" />
    </a>
  );
}

export function HelpCentre() {
  const { pathname } = useLocation();
  const outletContext = useOutletContext();
  const setMeta = outletContext?.setMeta;
  const currentItem = helpNavItemFor(pathname);
  const crumb = currentItem.description;
  const fold = useSubNavFold();
  const navId = useId();

  useEffect(() => {
    setMeta?.({ title: 'Help centre', crumb });
  }, [crumb]);

  return (
    <div className={cn('flex h-full min-h-0 min-w-0 flex-1', fold.isPhone && 'flex-col')} data-slot="help-centre">
      {fold.isPhone && <SubNavToggle fold={fold} label="Help" currentLabel={currentItem.label} controlsId={navId} />}
      <nav
        id={navId}
        aria-label="Help centre"
        className={cn(
          'flex shrink-0 flex-col',
          fold.isPhone ? 'max-h-[60%] w-full border-b border-border' : 'w-60 border-r border-border',
          fold.isPhone && !fold.open && 'hidden'
        )}
      >
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3" data-scroll-region="help-nav">
          <NavGroup label="Help centre" items={HELP_PAGES} />
          <NavGroup label="Guides" items={GUIDE_PAGES} />
        </div>
        <div className="shrink-0 border-t border-border px-2 py-2">
          <ContactLink />
        </div>
      </nav>
      {/* Focusable, so a keyboard can scroll a page that has no links (WCAG 2.1.1). */}
      <div
        className="min-h-0 min-w-0 flex-1 overflow-y-auto"
        data-scroll-region="help-content"
        role="region"
        aria-label="Help page"
        tabIndex={0}
      >
        <div className={cn('w-full max-w-[880px]', fold.isPhone ? 'px-4 py-4' : 'px-8 py-6')}>
          <Suspense fallback={<LoadingBlock lines={4} className="max-w-md" />}>
            <Outlet context={outletContext} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
