import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, BookOpen, BookText, CircleHelp, Compass, Info, Keyboard, Link2, Mail, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger
} from '@/components/primitives/dropdown-menu.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/primitives/tooltip.jsx';
import { getDeploymentConfig, supportContactAction } from '@/config/deploymentConfig.js';
import { useShellDialogs } from '@/components/layout/shellDialogs.jsx';

/** A web address opens in a new tab; a mailto: link hands over to the mail app. */
function isWebLink(href) {
  return /^https?:\/\//i.test(href);
}

function openExternal(href) {
  if (isWebLink(href)) window.open(href, '_blank', 'noopener,noreferrer');
  else window.location.href = href;
}

async function copyContact(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Contact copied', { description: text });
  } catch {
    toast('Contact Humaineeti', { description: text });
  }
}

/**
 * The menu's items, in order (docs/DESIGN.md §10). `key` is the number that
 * picks it while the menu is open; `href` marks a link that leaves the app
 * (it gets the trailing arrow). `group` starts a new divided group.
 */
function buildItems({ navigate, openPageHelp, openShortcuts, openAbout }) {
  const contact = supportContactAction();
  const contactItem = contact.kind === 'link'
    ? { key: '6', label: 'Contact Humaineeti', icon: Mail, href: contact.href }
    : { key: '6', label: 'Contact Humaineeti', icon: Mail, run: () => copyContact(contact.text) };

  // Links this deployment adds (deploymentConfig.externalLinks) sit with the contact; they have no number.
  const deploymentLinks = getDeploymentConfig().externalLinks.map((link) => ({ label: link.label, icon: Link2, href: link.href }));

  return [
    { group: 'learn', key: '1', label: 'Getting started', icon: Compass, run: () => navigate('/help/getting-started') },
    { group: 'learn', key: '2', label: 'Guide for this page', icon: BookOpen, run: openPageHelp },
    { group: 'learn', key: '3', label: 'Keyboard shortcuts', hint: '?', icon: Keyboard, run: openShortcuts },
    { group: 'learn', key: '4', label: 'What\'s new', icon: Sparkles, run: () => navigate('/help/whats-new') },
    { group: 'learn', key: '5', label: 'Glossary', icon: BookText, run: () => navigate('/help/glossary') },
    { group: 'contact', ...contactItem },
    ...deploymentLinks.map((link) => ({ group: 'contact', ...link })),
    { group: 'about', key: '7', label: 'About', icon: Info, run: openAbout }
  ];
}

function ItemContent({ item }) {
  const Icon = item.icon;
  return (
    <>
      <Icon className="size-4" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.href && <ArrowUpRight className="size-3.5 text-muted-foreground" aria-hidden="true" data-icon="external" />}
      {item.hint && <span className="font-mono text-xs text-muted-foreground" aria-hidden="true">{item.hint}</span>}
      {item.key && <DropdownMenuShortcut className="ml-1">{item.key}</DropdownMenuShortcut>}
    </>
  );
}

/**
 * The Help button in the sidebar footer (reference 2): grouped items with
 * leading icons, external-link arrows and number shortcuts 1–7.
 */
export function HelpMenu({ collapsed }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const dialogs = useShellDialogs();
  const items = buildItems({ navigate, ...dialogs });

  function activate(item) {
    if (item.href) openExternal(item.href);
    else item.run();
  }

  // Number keys pick an item while the menu is open.
  function onKeyDown(event) {
    const item = items.find((candidate) => candidate.key && candidate.key === event.key);
    if (!item) return;
    event.preventDefault();
    setOpen(false);
    activate(item);
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger
            className="state-layer flex h-8 items-center gap-2 px-2 text-sm text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Help"
          >
            <CircleHelp className="size-4" aria-hidden="true" />
            {!collapsed && <span>Help</span>}
          </DropdownMenuTrigger>
        </TooltipTrigger>
        {collapsed && <TooltipContent side="right">Help</TooltipContent>}
      </Tooltip>
      <DropdownMenuContent side="top" align="start" className="w-64" onKeyDown={onKeyDown}>
        <DropdownMenuLabel>Help</DropdownMenuLabel>
        {items.map((item, index) => {
          const startsGroup = index > 0 && items[index - 1].group !== item.group;
          return (
            <React.Fragment key={item.label}>
              {startsGroup && <DropdownMenuSeparator />}
              {item.href ? (
                <DropdownMenuItem asChild>
                  <a
                    href={item.href}
                    target={isWebLink(item.href) ? '_blank' : undefined}
                    rel={isWebLink(item.href) ? 'noopener noreferrer' : undefined}
                    data-external="true"
                  >
                    <ItemContent item={item} />
                  </a>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={item.run}>
                  <ItemContent item={item} />
                </DropdownMenuItem>
              )}
            </React.Fragment>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
