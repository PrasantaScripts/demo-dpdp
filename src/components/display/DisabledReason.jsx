import React from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/primitives/tooltip.jsx';

/**
 * Says why a control is off. A disabled button gets no pointer or focus
 * events, so the tooltip sits on a focusable wrapper around it. Without a
 * `reason` the child renders as it is.
 *
 *   <DisabledReason reason={draft ? null : 'There is no response draft to send yet.'}>
 *     <Button disabled={!draft}>Send</Button>
 *   </DisabledReason>
 *
 * @param {{ reason?: string|null, children: React.ReactNode }} props
 */
export function DisabledReason({ reason, children }) {
  if (!reason) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  );
}
