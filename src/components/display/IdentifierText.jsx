import React from 'react';
import { Link } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { HoverCard, HoverCardTrigger, HoverCardContent } from '@/components/primitives/hover-card.jsx';
import { cn } from '@/lib/utils';

const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** True for app-internal paths ("/dsar/12"), which use the router instead of a full page load. */
function isInternalPath(href) {
  return typeof href === 'string' && href.startsWith('/') && !href.startsWith('//');
}

/**
 * An ID or clause reference in 12px IBM Plex Mono (docs/DESIGN.md §4, §8):
 * "DSAR-2026-126", "S.6(1)". Copies on click, can link to its record and can
 * preview the record in a hover card (300ms delay).
 *
 * Without `href`, clicking the ID copies it. With `href`, the ID is a link and
 * a small copy button sits after it (shown on hover or keyboard focus).
 *
 * @example <IdentifierText value="INC-2026-001" href="/incidents/INC-2026-001" />
 *
 * @param {object} props
 * @param {string} props.value the identifier, shown exactly as given
 * @param {boolean} [props.copyable=true] copy to the clipboard on click, with a toast
 * @param {string} [props.href] internal path (router link) or external URL
 * @param {React.ReactNode} [props.hoverCard] read-only preview shown on hover
 * @param {string} [props.className]
 */
export function IdentifierText({ value, copyable = true, href, hoverCard, className }) {
  if (value === null || value === undefined || value === '') return null;
  const text = String(value);

  async function copyToClipboard(event) {
    // IDs often sit inside clickable table rows; copying must not also select the row.
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      toast(`Copied ${text}`);
    } catch {
      toast('Could not copy. Select the text and copy it with Ctrl+C.');
    }
  }

  let identifier;
  if (href) {
    // A faint underline marks the link without breaking the muted mono look.
    const linkClass = cn('underline decoration-border underline-offset-2 hover:text-foreground hover:decoration-current', FOCUS_RING);
    identifier = isInternalPath(href)
      ? <Link to={href} className={linkClass}>{text}</Link>
      : <a href={href} className={linkClass}>{text}</a>;
  } else if (copyable) {
    identifier = (
      <button type="button" onClick={copyToClipboard} title="Copy" aria-label={`Copy ${text}`} className={cn('state-layer', FOCUS_RING)}>
        {text}
      </button>
    );
  } else {
    identifier = <span>{text}</span>;
  }

  if (hoverCard) {
    identifier = (
      <HoverCard>
        <HoverCardTrigger asChild>{identifier}</HoverCardTrigger>
        <HoverCardContent>{hoverCard}</HoverCardContent>
      </HoverCard>
    );
  }

  return (
    <span className={cn('group inline-flex items-center gap-1 font-mono text-xs text-muted-foreground', className)}>
      {identifier}
      {href && copyable && (
        <button
          type="button"
          onClick={copyToClipboard}
          aria-label={`Copy ${text}`}
          className={cn('state-layer inline-flex size-5 items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100', FOCUS_RING)}
        >
          <Copy className="size-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
